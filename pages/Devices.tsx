import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { NetworkDevice, DeviceStatus } from '../types/network'
import styles from './Devices.module.css'

const typeLabels: Record<NetworkDevice['type'], string> = {
  router: 'Router',
  switch: 'Switch',
  server: 'Server',
  workstation: 'Workstation',
  other: 'Other',
}

const deviceTypes: NetworkDevice['type'][] = ['router', 'switch', 'server', 'workstation', 'other']

const getStatusColorClass = (status: DeviceStatus): string => {
  switch (status) {
    case 'online':
      return styles.statusOnline
    case 'offline':
      return styles.statusOffline
    case 'degraded':
      return styles.statusDegraded
    case 'unknown':
      return styles.statusUnknown
  }
}

export default function Devices() {
  const [devices, setDevices] = useState<NetworkDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [testing, setTesting] = useState<string | null>(null)

  const loadDevices = async () => {
    try {
      setError(null)
      const data = await api.getDevices()
      setDevices(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDevices()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this device?')) return

    try {
      setDeleting(id)
      await api.deleteDevice(id)
      await loadDevices()
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete device')
    } finally {
      setDeleting(null)
    }
  }

  const handleTestDevice = async (id: string) => {
    try {
      setTesting(id)
      const result = await api.testDevice(id)
      setDevices((prev) => prev.map((d) => (d.id === id ? result.device : d)))
      if (result.probe.reachable) {
        const latencyText =
          result.probe.latencyMs != null ? `${result.probe.latencyMs} ms` : 'latency unavailable'
        alert(`Device reachable: ${latencyText}`)
      } else {
        alert('Device not reachable from backend host.')
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to test device')
    } finally {
      setTesting(null)
    }
  }

  if (loading) return <div className={styles.centered}>Loading devices…</div>
  if (error) return <div className={styles.error}>Error: {error}</div>

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Network devices</h1>
        <button onClick={() => setShowAddForm(true)} className={styles.addButton}>
          + Add Device
        </button>
      </div>

      {showAddForm && (
        <AddDeviceForm
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false)
            loadDevices()
          }}
        />
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Status</th>
              <th className={styles.th}>Name</th>
              <th className={styles.th}>IP</th>
              <th className={styles.th}>Type</th>
              <th className={styles.th}>Latency</th>
              <th className={styles.th}>Last seen</th>
              <th className={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d.id} className={styles.tr}>
                <td className={styles.td}>
                  <span
                    className={`${styles.statusDot} ${getStatusColorClass(d.status)}`}
                    title={d.status}
                  />
                  {d.status}
                </td>
                <td className={styles.td}>
                  <Link to={`/devices/${d.id}`} className={styles.nameLink}>
                    <span className={styles.name}>{d.name}</span>
                  </Link>
                  {d.location && (
                    <span className={styles.location}>{d.location}</span>
                  )}
                </td>
                <td className={styles.td}>
                  <code className={styles.code}>{d.ip}</code>
                </td>
                <td className={styles.td}>{typeLabels[d.type]}</td>
                <td className={styles.td}>
                  {d.latencyMs != null ? `${d.latencyMs} ms` : '—'}
                </td>
                <td className={styles.td}>
                  {new Date(d.lastSeen).toLocaleString()}
                </td>
                <td className={styles.td}>
                  <button
                    onClick={() => handleTestDevice(d.id)}
                    disabled={testing === d.id}
                    className={`${styles.testButton} ${testing === d.id ? styles.testButtonDisabled : ''}`}
                  >
                    {testing === d.id ? 'Testing...' : 'Test'}
                  </button>
                  {(d.status === 'offline' || d.status === 'degraded') && (
                    <button
                      onClick={() => handleDelete(d.id)}
                      disabled={deleting === d.id}
                      className={`${styles.deleteButton} ${deleting === d.id ? styles.deleteButtonDisabled : ''}`}
                    >
                      {deleting === d.id ? 'Deleting...' : 'Delete'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AddDeviceForm({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: () => void
}) {
  const [formData, setFormData] = useState({
    name: '',
    ip: '',
    type: 'other' as NetworkDevice['type'],
    location: '',
    mac: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await api.createDevice({
        name: formData.name,
        ip: formData.ip,
        type: formData.type,
        location: formData.location || undefined,
        mac: formData.mac || undefined,
      })
      onSuccess()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create device')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Add New Device</h2>
          <button onClick={onClose} className={styles.closeButton}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.formError}>{error}</div>}

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Name <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={styles.input}
              placeholder="e.g., Core Router"
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              IP Address <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              required
              value={formData.ip}
              onChange={(e) => setFormData({ ...formData, ip: e.target.value })}
              className={styles.input}
              placeholder="e.g., 192.168.1.1"
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>
              Type <span className={styles.required}>*</span>
            </label>
            <select
              required
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value as NetworkDevice['type'] })
              }
              className={styles.select}
              aria-label="Device type"
            >
              {deviceTypes.map((t) => (
                <option key={t} value={t}>
                  {typeLabels[t]}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Location (optional)</label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className={styles.input}
              placeholder="e.g., Rack A"
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>MAC Address (optional)</label>
            <input
              type="text"
              value={formData.mac}
              onChange={(e) => setFormData({ ...formData, mac: e.target.value })}
              className={styles.input}
              placeholder="e.g., 00:11:22:33:44:55"
            />
          </div>

          <div className={styles.formActions}>
            <button type="button" onClick={onClose} className={styles.cancelButton}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={styles.submitButton}>
              {submitting ? 'Adding...' : 'Add Device'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

