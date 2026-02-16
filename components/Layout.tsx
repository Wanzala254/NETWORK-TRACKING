import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api, getTokenUser, logout } from '../api/client'
import styles from './Layout.module.css'

interface LayoutProps {
  children: React.ReactNode
}

interface NavItem {
  path: string
  label: string
  badge?: number
}

interface AdminNotification {
  id: string
  message: string
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeAlertCount, setActiveAlertCount] = useState(0)
  const [pendingTicketCount, setPendingTicketCount] = useState(0)
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [user, setUser] = useState<{ id: string; username: string; role: string } | null>(null)
  const [adminOpen, setAdminOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const knownActiveAlertIds = useRef<Set<string>>(new Set())
  const knownPendingTicketIds = useRef<Set<string>>(new Set())
  const hasInitializedNotificationBaseline = useRef(false)

  const isAdmin = user?.role === 'admin'
  const dashboardPath = isAdmin ? '/admin/dashboard' : '/user/dashboard'

  useEffect(() => {
    setUser(getTokenUser())
  }, [location.pathname])

  useEffect(() => {
    let cancelled = false
    if (!isAdmin) {
      setActiveAlertCount(0)
      setPendingTicketCount(0)
      hasInitializedNotificationBaseline.current = false
      knownActiveAlertIds.current = new Set()
      knownPendingTicketIds.current = new Set()
      return
    }

    const notifyAdmin = (message: string) => {
      const id = `${Date.now()}-${Math.random()}`
      setNotifications((prev) => [...prev, { id, message }])
      setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.id !== id))
      }, 6000)

      if (typeof window !== 'undefined' && 'Notification' in window) {
        const sendBrowserNotification = () => {
          new Notification('Network Tracker Alert', { body: message })
        }

        if (Notification.permission === 'granted') {
          sendBrowserNotification()
        } else if (Notification.permission === 'default') {
          Notification.requestPermission().then((permission) => {
            if (permission === 'granted') sendBrowserNotification()
          })
        }
      }
    }

    const loadAdminNotifications = async () => {
      try {
        const [alerts, messages] = await Promise.all([
          api.getAlerts('active'),
          api.getMessages(),
        ])
        if (cancelled) return

        setActiveAlertCount(alerts.length)
        const pendingTickets = messages.filter((m) => m.status === 'pending')
        setPendingTicketCount(pendingTickets.length)

        const currentActiveAlertIds = new Set(alerts.map((a) => a.id))
        const currentPendingTicketIds = new Set(pendingTickets.map((m) => m.id))

        if (hasInitializedNotificationBaseline.current) {
          for (const alert of alerts) {
            if (!knownActiveAlertIds.current.has(alert.id)) {
              notifyAdmin(`New alert: ${alert.title}`)
            }
          }
          for (const ticket of pendingTickets) {
            if (!knownPendingTicketIds.current.has(ticket.id)) {
              notifyAdmin(`New ticket from ${ticket.userName}`)
            }
          }
        } else {
          hasInitializedNotificationBaseline.current = true
        }

        knownActiveAlertIds.current = currentActiveAlertIds
        knownPendingTicketIds.current = currentPendingTicketIds
      } catch (e) {
        if (!cancelled) {
          setActiveAlertCount(0)
          setPendingTicketCount(0)
        }
      }
    }

    loadAdminNotifications()
    const interval = setInterval(loadAdminNotifications, 5000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [isAdmin])

  const adminItems = useMemo<NavItem[]>(
    () => [
      { path: '/admin/dashboard', label: 'Dashboard' },
      { path: '/devices', label: 'Devices' },
      { path: '/alerts', label: 'Alerts', badge: activeAlertCount > 0 ? activeAlertCount : undefined },
      { path: '/tickets', label: 'Tickets', badge: pendingTicketCount > 0 ? pendingTicketCount : undefined },
      { path: '/settings', label: 'Settings' },
    ],
    [activeAlertCount, pendingTicketCount]
  )

  const userItems: NavItem[] = [
    { path: '/user/dashboard', label: 'Dashboard' },
    { path: '/speed', label: 'Network Speed' },
    { path: '/events', label: 'Events' },
    { path: '/report', label: 'Report Issue' },
  ]

  const isActive = (path: string) => {
    if (path === '/devices' && location.pathname.startsWith('/devices')) return true
    return location.pathname === path
  }

  const handleLogout = () => {
    logout()
    setUser(null)
    navigate('/login')
  }

  return (
    <div className={styles.wrapper}>
      {user && (
        <aside className={styles.sidebar}>
          <Link to={dashboardPath} className={styles.logo}>
            <span className={styles.logoIcon}>*</span>
            Network Tracker
          </Link>

          {isAdmin && (
            <div className={styles.group}>
              <button className={styles.groupToggle} onClick={() => setAdminOpen((v) => !v)} type="button">
                Admin Pages
                <span className={styles.chevron}>{adminOpen ? 'v' : '>'}</span>
              </button>
              {adminOpen && (
                <nav className={styles.groupItems}>
                  {adminItems.map(({ path, label, badge }) => (
                    <Link
                      key={path}
                      to={path}
                      className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`}
                    >
                      {label}
                      {badge !== undefined && badge > 0 && <span className={styles.badge}>{badge}</span>}
                    </Link>
                  ))}
                </nav>
              )}
            </div>
          )}

          <div className={styles.group}>
            <button className={styles.groupToggle} onClick={() => setUserOpen((v) => !v)} type="button">
              User Pages
              <span className={styles.chevron}>{userOpen ? 'v' : '>'}</span>
            </button>
            {userOpen && (
              <nav className={styles.groupItems}>
                {userItems.map(({ path, label }) => (
                  <Link
                    key={path}
                    to={path}
                    className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            )}
          </div>

          <button type="button" onClick={handleLogout} className={`${styles.navLink} ${styles.logoutButton}`}>
            Logout ({user.username})
          </button>
        </aside>
      )}

      <div className={styles.content}>
        {notifications.length > 0 && (
          <div className={styles.notifications}>
            {notifications.map((n) => (
              <div key={n.id} className={styles.notificationToast}>
                {n.message}
              </div>
            ))}
          </div>
        )}
        {!user && (
          <header className={styles.header}>
            <Link to="/login" className={styles.logo}>
              <span className={styles.logoIcon}>*</span>
              Network Tracker
            </Link>
            <div className={styles.headerLinks}>
              <Link to="/login" className={styles.navLink}>Login</Link>
              <Link to="/signup" className={styles.navLink}>Sign Up</Link>
            </div>
          </header>
        )}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  )
}
