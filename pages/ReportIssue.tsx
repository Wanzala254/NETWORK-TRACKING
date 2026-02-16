import { useEffect, useState } from 'react'
import { api, getTokenUser } from '../api/client'
import type { NetworkMessage } from '../types/network'

export default function ReportIssue() {
  const tokenUser = getTokenUser()
  const [formData, setFormData] = useState({
    userName: tokenUser?.username || '',
    userEmail: '',
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [autoReply, setAutoReply] = useState<string | null>(null)
  const [myTickets, setMyTickets] = useState<NetworkMessage[]>([])
  const [loadingTickets, setLoadingTickets] = useState(true)
  const [ticketError, setTicketError] = useState<string | null>(null)

  const loadMyTickets = async () => {
    try {
      setTicketError(null)
      const data = await api.getMyMessages()
      setMyTickets(data)
    } catch (e) {
      setTicketError(e instanceof Error ? e.message : 'Failed to load your tickets')
    } finally {
      setLoadingTickets(false)
    }
  }

  useEffect(() => {
    loadMyTickets()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    setAutoReply(null)
    setSubmitting(true)

    try {
      const created: NetworkMessage = await api.createMessage({
        userName: formData.userName || tokenUser?.username || '',
        userEmail: formData.userEmail || undefined,
        message: formData.message,
      })
      setAutoReply(created.adminResponse || null)
      setSuccess(true)
      setFormData((prev) => ({ ...prev, userEmail: '', message: '' }))
      await loadMyTickets()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit report')
    } finally {
      setSubmitting(false)
    }
  }

  const getQuickFixTips = (issueText: string) => {
    const text = issueText.toLowerCase()
    const tips: string[] = []

    if (text.includes('wifi') || text.includes('wireless')) {
      tips.push('Turn Wi-Fi off and on, then reconnect to the network.')
    }
    if (text.includes('internet') || text.includes('no network') || text.includes('offline')) {
      tips.push('Restart your router or modem and wait 2 minutes before retrying.')
    }
    if (text.includes('slow') || text.includes('latency') || text.includes('lag')) {
      tips.push('Close heavy downloads/streams and run a speed test again.')
    }
    if (text.includes('dns') || text.includes('cannot reach') || text.includes('website')) {
      tips.push('Flush DNS cache or try switching DNS to 8.8.8.8 temporarily.')
    }
    if (text.includes('password') || text.includes('login') || text.includes('auth')) {
      tips.push('Re-enter credentials and confirm caps lock is not enabled.')
    }
    if (tips.length === 0) {
      tips.push('Try restarting your device and reconnecting to the network.')
    }

    return tips.slice(0, 3)
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Report Network Issue</h1>
      <p style={styles.description}>
        If you're experiencing network connectivity issues, please fill out the form below.
        Our admin team will be notified and will respond with an estimated resolution time.
      </p>

      {success && (
        <div style={styles.success}>
          Your report has been submitted successfully. The admin team has been notified.
          {autoReply && (
            <div style={styles.autoReply}>
              System response: {autoReply}
            </div>
          )}
        </div>
      )}

      {error && <div style={styles.error}>Error: {error}</div>}

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.formGroup}>
          <label style={styles.label}>
            Your Name <span style={styles.required}>*</span>
          </label>
          <input
            type="text"
            required
            value={formData.userName}
            onChange={(e) => setFormData({ ...formData, userName: e.target.value })}
            style={styles.input}
            placeholder="e.g., John Doe"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Email (optional)</label>
          <input
            type="email"
            value={formData.userEmail}
            onChange={(e) => setFormData({ ...formData, userEmail: e.target.value })}
            style={styles.input}
            placeholder="your.email@example.com"
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>
            Issue Description <span style={styles.required}>*</span>
          </label>
          <textarea
            required
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            style={styles.textarea}
            placeholder="Describe the network issue you're experiencing..."
            rows={6}
          />
        </div>

        <button type="submit" disabled={submitting} style={styles.submitButton}>
          {submitting ? 'Submitting...' : 'Submit Report'}
        </button>
      </form>

      <section style={styles.ticketSection}>
        <div style={styles.ticketSectionHeader}>
          <h2 style={styles.ticketTitle}>My Raised Tickets</h2>
          <button type="button" onClick={loadMyTickets} style={styles.refreshButton}>
            Refresh
          </button>
        </div>

        {loadingTickets && <div style={styles.ticketInfo}>Loading your tickets...</div>}
        {ticketError && <div style={styles.error}>Error: {ticketError}</div>}
        {!loadingTickets && !ticketError && myTickets.length === 0 && (
          <div style={styles.ticketInfo}>You have not raised any tickets yet.</div>
        )}

        {!loadingTickets &&
          !ticketError &&
          myTickets.map((ticket) => {
            const quickFixTips = getQuickFixTips(ticket.message)
            return (
              <article key={ticket.id} style={styles.ticketCard}>
                <div style={styles.ticketTop}>
                  <span style={styles.ticketId}>Ticket #{ticket.id}</span>
                  <span
                    style={{
                      ...styles.statusBadge,
                      ...(ticket.status === 'resolved'
                        ? styles.resolvedBadge
                        : ticket.status === 'in_progress'
                          ? styles.inProgressBadge
                          : styles.pendingBadge),
                    }}
                  >
                    {ticket.status === 'in_progress' ? 'In Progress' : ticket.status}
                  </span>
                </div>

                <div style={styles.ticketBlock}>
                  <div style={styles.ticketLabel}>Your Issue</div>
                  <div style={styles.ticketText}>{ticket.message}</div>
                </div>

                <div style={styles.ticketBlock}>
                  <div style={styles.ticketLabel}>Admin Response</div>
                  <div style={styles.ticketText}>
                    {ticket.adminResponse || 'No admin response yet.'}
                  </div>
                </div>

                {ticket.status !== 'resolved' && (
                  <div style={styles.ticketBlock}>
                    <div style={styles.ticketLabel}>Quick Self-Help (for simple issues)</div>
                    <ul style={styles.tipList}>
                      {quickFixTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div style={styles.ticketMeta}>
                  Created: {new Date(ticket.createdAt).toLocaleString()} | Updated:{' '}
                  {new Date(ticket.updatedAt).toLocaleString()}
                </div>
              </article>
            )
          })}
      </section>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 700,
    margin: '0 auto',
  },
  title: {
    marginBottom: '0.5rem',
    fontSize: '1.75rem',
  },
  description: {
    marginBottom: '2rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  success: {
    padding: '1rem',
    background: 'rgba(63, 185, 80, 0.1)',
    border: '1px solid var(--success)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--success)',
    marginBottom: '1.5rem',
  },
  autoReply: {
    marginTop: '0.75rem',
    color: 'var(--text-primary)',
    background: 'rgba(88, 166, 255, 0.12)',
    border: '1px solid rgba(88, 166, 255, 0.35)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.65rem 0.75rem',
  },
  error: {
    padding: '1rem',
    background: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid var(--danger)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--danger)',
    marginBottom: '1.5rem',
  },
  form: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1.5rem',
  },
  formGroup: {
    marginBottom: '1.25rem',
  },
  label: {
    display: 'block',
    marginBottom: '0.5rem',
    fontSize: '0.9375rem',
    fontWeight: 500,
    color: 'var(--text-primary)',
  },
  required: {
    color: 'var(--danger)',
  },
  input: {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.9375rem',
    fontFamily: 'inherit',
  },
  textarea: {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.9375rem',
    fontFamily: 'inherit',
    resize: 'vertical',
    minHeight: 120,
  },
  submitButton: {
    padding: '0.75rem 1.5rem',
    background: 'var(--accent)',
    color: 'var(--text-primary)',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    fontSize: '1rem',
    fontWeight: 500,
    cursor: 'pointer',
    width: '100%',
  },
  ticketSection: {
    marginTop: '2rem',
  },
  ticketSectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  ticketTitle: {
    margin: 0,
    fontSize: '1.25rem',
  },
  refreshButton: {
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    padding: '0.45rem 0.75rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  ticketInfo: {
    padding: '0.85rem',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-secondary)',
    background: 'var(--bg-secondary)',
  },
  ticketCard: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1rem',
    marginBottom: '0.9rem',
  },
  ticketTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  ticketId: {
    fontWeight: 600,
    fontSize: '0.9rem',
  },
  statusBadge: {
    fontSize: '0.75rem',
    fontWeight: 700,
    borderRadius: '999px',
    padding: '0.2rem 0.55rem',
    textTransform: 'capitalize',
  },
  pendingBadge: {
    background: 'rgba(210, 153, 34, 0.2)',
    color: 'var(--warning)',
  },
  inProgressBadge: {
    background: 'rgba(88, 166, 255, 0.2)',
    color: 'var(--accent)',
  },
  resolvedBadge: {
    background: 'rgba(63, 185, 80, 0.2)',
    color: 'var(--success)',
  },
  ticketBlock: {
    marginBottom: '0.65rem',
  },
  ticketLabel: {
    fontSize: '0.82rem',
    color: 'var(--text-secondary)',
    marginBottom: '0.25rem',
    fontWeight: 600,
  },
  ticketText: {
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.65rem 0.75rem',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
  },
  tipList: {
    margin: 0,
    paddingLeft: '1.2rem',
    color: 'var(--text-primary)',
  },
  ticketMeta: {
    marginTop: '0.6rem',
    fontSize: '0.76rem',
    color: 'var(--text-secondary)',
  },
}
