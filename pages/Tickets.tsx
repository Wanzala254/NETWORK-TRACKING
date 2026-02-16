import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { NetworkMessage, MessageStatus } from '../types/network'

const statusColors: Record<MessageStatus, string> = {
  pending: 'var(--warning)',
  in_progress: 'var(--accent)',
  resolved: 'var(--success)',
}

const statusLabels: Record<MessageStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  resolved: 'Resolved',
}

export default function Tickets() {
  const [messages, setMessages] = useState<NetworkMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedMessage, setSelectedMessage] = useState<NetworkMessage | null>(null)
  const [responseDraft, setResponseDraft] = useState('')
  const [sendingResponse, setSendingResponse] = useState(false)
  const [resolvingIssue, setResolvingIssue] = useState(false)

  const loadMessages = async () => {
    try {
      setError(null)
      const data = await api.getMessages()
      setMessages(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load messages')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMessages()
  }, [])

  useEffect(() => {
    setResponseDraft(selectedMessage?.adminResponse || '')
  }, [selectedMessage])

  const handleUpdate = async (
    id: string,
    updates: { status?: MessageStatus; adminResponse?: string; estimatedFixTime?: string }
  ) => {
    try {
      const updated = await api.updateMessage(id, updates)
      setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)))
      if (selectedMessage?.id === id) setSelectedMessage(updated)
      return updated
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to update message')
      return null
    }
  }

  const handleSendResponse = async () => {
    if (!selectedMessage) return
    const trimmed = responseDraft.trim()
    if (!trimmed) {
      alert('Enter a response before sending.')
      return
    }

    try {
      setSendingResponse(true)
      const nextStatus: MessageStatus =
        selectedMessage.status === 'pending' ? 'in_progress' : selectedMessage.status

      await handleUpdate(selectedMessage.id, {
        adminResponse: trimmed,
        status: nextStatus,
      })
      alert('Response sent to user ticket.')
    } finally {
      setSendingResponse(false)
    }
  }

  const handleMarkResolved = async () => {
    if (!selectedMessage) return
    if (selectedMessage.status !== 'in_progress') {
      alert('Ticket must be in progress before resolving.')
      return
    }

    try {
      setResolvingIssue(true)
      const resolved = await handleUpdate(selectedMessage.id, {
        status: 'resolved',
        adminResponse: 'System update: The reported issue has been resolved.',
      })
      if (resolved?.adminResponse) {
        setResponseDraft(resolved.adminResponse)
      }
      alert('Issue marked as resolved and system response sent.')
    } finally {
      setResolvingIssue(false)
    }
  }

  if (loading) return <div style={styles.centered}>Loading tickets…</div>
  if (error) return <div style={styles.error}>Error: {error}</div>

  const pendingCount = messages.filter((m) => m.status === 'pending').length

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Network Issue Tickets</h1>
          <p style={styles.subtitle}>
            {pendingCount} pending {pendingCount === 1 ? 'ticket' : 'tickets'}
          </p>
        </div>
      </div>

      <div style={styles.layout}>
        <div style={styles.list}>
          {messages.length === 0 ? (
            <div style={styles.empty}>No tickets yet</div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                onClick={() => setSelectedMessage(msg)}
                style={{
                  ...styles.ticketCard,
                  ...(selectedMessage?.id === msg.id ? styles.ticketCardActive : {}),
                }}
              >
                <div style={styles.ticketHeader}>
                  <span style={styles.ticketUser}>{msg.userName}</span>
                  <span
                    style={{
                      ...styles.statusBadge,
                      background: statusColors[msg.status],
                    }}
                  >
                    {statusLabels[msg.status]}
                  </span>
                </div>
                <p style={styles.ticketPreview}>
                  {msg.message.length > 100
                    ? `${msg.message.substring(0, 100)}...`
                    : msg.message}
                </p>
                <div style={styles.ticketMeta}>
                  {new Date(msg.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>

        {selectedMessage && (
          <div style={styles.detail}>
            <div style={styles.detailHeader}>
              <h2 style={styles.detailTitle}>Ticket Details</h2>
              <button
                onClick={() => setSelectedMessage(null)}
                style={styles.closeButton}
              >
                ×
              </button>
            </div>

            <div style={styles.detailContent}>
              <div style={styles.detailSection}>
                <div style={styles.detailLabel}>User</div>
                <div style={styles.detailValue}>
                  {selectedMessage.userName}
                  {selectedMessage.userEmail && (
                    <span style={styles.email}> ({selectedMessage.userEmail})</span>
                  )}
                </div>
              </div>

              <div style={styles.detailSection}>
                <div style={styles.detailLabel}>Status</div>
                <select
                  value={selectedMessage.status}
                  onChange={(e) =>
                    handleUpdate(selectedMessage.id, {
                      status: e.target.value as MessageStatus,
                    })
                  }
                  style={styles.statusSelect}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
                {selectedMessage.status === 'in_progress' && (
                  <div style={styles.resolveActionWrap}>
                    <button
                      type="button"
                      onClick={handleMarkResolved}
                      disabled={resolvingIssue}
                      style={styles.resolveButton}
                    >
                      {resolvingIssue ? 'Resolving...' : 'Mark Resolved'}
                    </button>
                  </div>
                )}
              </div>

              <div style={styles.detailSection}>
                <div style={styles.detailLabel}>Issue</div>
                <div style={styles.messageBox}>{selectedMessage.message}</div>
              </div>

              <div style={styles.detailSection}>
                <div style={styles.detailLabel}>Admin Response</div>
                <textarea
                  value={responseDraft}
                  onChange={(e) => setResponseDraft(e.target.value)}
                  style={styles.responseTextarea}
                  placeholder="Enter your response to the user..."
                  rows={4}
                />
                <div style={styles.responseActions}>
                  <button
                    type="button"
                    onClick={handleSendResponse}
                    disabled={sendingResponse}
                    style={styles.sendButton}
                  >
                    {sendingResponse ? 'Sending...' : 'Send Response'}
                  </button>
                </div>
              </div>

              <div style={styles.detailSection}>
                <div style={styles.detailLabel}>Estimated Fix Time</div>
                <input
                  type="datetime-local"
                  value={
                    selectedMessage.estimatedFixTime
                      ? new Date(selectedMessage.estimatedFixTime)
                          .toISOString()
                          .slice(0, 16)
                      : ''
                  }
                  onChange={(e) =>
                    handleUpdate(selectedMessage.id, {
                      estimatedFixTime: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : undefined,
                    })
                  }
                  style={styles.datetimeInput}
                />
                {selectedMessage.estimatedFixTime && (
                  <div style={styles.fixTimeDisplay}>
                    Estimated: {new Date(selectedMessage.estimatedFixTime).toLocaleString()}
                  </div>
                )}
              </div>

              <div style={styles.detailMeta}>
                <div>
                  Created: {new Date(selectedMessage.createdAt).toLocaleString()}
                </div>
                <div>
                  Updated: {new Date(selectedMessage.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: '100%',
  },
  header: {
    marginBottom: '1.5rem',
  },
  title: {
    margin: 0,
    fontSize: '1.75rem',
  },
  subtitle: {
    margin: '0.25rem 0 0 0',
    color: 'var(--text-secondary)',
    fontSize: '0.9375rem',
  },
  centered: {
    textAlign: 'center',
    padding: '3rem',
    color: 'var(--text-secondary)',
  },
  error: {
    color: 'var(--danger)',
    padding: '1rem',
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: '400px 1fr',
    gap: '1.5rem',
    height: 'calc(100vh - 200px)',
  },
  list: {
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  empty: {
    padding: '2rem',
    textAlign: 'center',
    color: 'var(--text-secondary)',
  },
  ticketCard: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '1rem',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  ticketCardActive: {
    borderColor: 'var(--accent)',
    background: 'var(--bg-tertiary)',
  },
  ticketHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.5rem',
  },
  ticketUser: {
    fontWeight: 600,
    fontSize: '0.9375rem',
  },
  statusBadge: {
    padding: '0.25rem 0.5rem',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.75rem',
    fontWeight: 500,
    color: 'white',
  },
  ticketPreview: {
    margin: '0.5rem 0',
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  ticketMeta: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
  },
  detail: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  detailHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1.25rem',
    borderBottom: '1px solid var(--border)',
  },
  detailTitle: {
    margin: 0,
    fontSize: '1.25rem',
  },
  closeButton: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '1.5rem',
    cursor: 'pointer',
    padding: 0,
    width: 32,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailContent: {
    padding: '1.25rem',
    overflowY: 'auto',
    flex: 1,
  },
  detailSection: {
    marginBottom: '1.5rem',
  },
  detailLabel: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    marginBottom: '0.5rem',
  },
  detailValue: {
    fontSize: '0.9375rem',
  },
  email: {
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
  },
  statusSelect: {
    padding: '0.5rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.9375rem',
    cursor: 'pointer',
  },
  messageBox: {
    padding: '1rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.9375rem',
    lineHeight: 1.6,
    whiteSpace: 'pre-wrap',
  },
  responseTextarea: {
    width: '100%',
    padding: '0.75rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.9375rem',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  responseActions: {
    marginTop: '0.75rem',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  sendButton: {
    border: '1px solid var(--accent)',
    background: 'var(--accent)',
    color: 'white',
    borderRadius: 'var(--radius-sm)',
    padding: '0.5rem 0.9rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  resolveActionWrap: {
    marginTop: '0.75rem',
  },
  resolveButton: {
    border: '1px solid var(--success)',
    background: 'rgba(63, 185, 80, 0.2)',
    color: 'var(--success)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.45rem 0.8rem',
    fontSize: '0.8125rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  datetimeInput: {
    width: '100%',
    padding: '0.5rem',
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.9375rem',
    fontFamily: 'inherit',
  },
  fixTimeDisplay: {
    marginTop: '0.5rem',
    fontSize: '0.875rem',
    color: 'var(--accent)',
    fontWeight: 500,
  },
  detailMeta: {
    marginTop: '1.5rem',
    paddingTop: '1.5rem',
    borderTop: '1px solid var(--border)',
    fontSize: '0.8125rem',
    color: 'var(--text-secondary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
}
