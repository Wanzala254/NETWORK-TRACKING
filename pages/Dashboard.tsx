import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { NetworkStats, TrafficSample, SpeedStats, NetworkHealth } from '../types/network'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const [stats, setStats] = useState<NetworkStats | null>(null)
  const [traffic, setTraffic] = useState<TrafficSample[]>([])
  const [speedStats, setSpeedStats] = useState<SpeedStats | null>(null)
  const [health, setHealth] = useState<NetworkHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        setError(null)
        const [s, t, speed, h] = await Promise.all([
          api.getStats(),
          api.getTraffic(),
          api.getSpeed(),
          api.getHealth(),
        ])
        if (!cancelled) {
          setStats(s)
          setTraffic(t)
          setSpeedStats(speed)
          setHealth(h)
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) return <div className={styles.centered}>Loading…</div>
  if (error) return <div className={styles.error}>Error: {error}</div>
  if (!stats) return null

  const onlinePct = stats.totalDevices
    ? Math.round((stats.onlineCount / stats.totalDevices) * 100)
    : 0

  const maxTraffic = traffic.length
    ? Math.max(...traffic.map((t) => t.bytesIn + t.bytesOut), 1)
    : 1

  const getTrafficBarClass = (height: number): string => {
    if (height < 15) return styles.barSmall
    if (height < 35) return styles.barLow
    if (height < 55) return styles.barMedium
    if (height < 75) return styles.barHigh
    return styles.barMax
  }

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'excellent':
        return styles.colorSuccess
      case 'good':
        return styles.colorAccent
      case 'fair':
        return styles.colorWarning
      case 'poor':
      case 'critical':
        return styles.colorDanger
      default:
        return styles.colorTextSecondary
    }
  }

  return (
    <div>
      <h1 className={styles.title}>Dashboard</h1>
      {health && (
        <div className={styles.healthCard}>
          <div className={styles.healthHeader}>
            <div>
              <div className={styles.healthLabel}>Network Health Score</div>
              <div
                className={`${styles.healthScore} ${getHealthColor(health.status)}`}
              >
                {health.score}/100
              </div>
              <div className={styles.healthStatus}>
                Status: <span className={styles.capitalize}>{health.status}</span>
              </div>
            </div>
            <div className={styles.healthFactors}>
              <div className={styles.factor}>
                <span className={styles.factorLabel}>Device Uptime:</span>
                <span>{health.factors.deviceUptime}%</span>
              </div>
              <div className={styles.factor}>
                <span className={styles.factorLabel}>Network Speed:</span>
                <span>{health.factors.networkSpeed}%</span>
              </div>
              <div className={styles.factor}>
                <span className={styles.factorLabel}>Latency:</span>
                <span>{health.factors.latency}%</span>
              </div>
              <div className={styles.factor}>
                <span className={styles.factorLabel}>Device Health:</span>
                <span>{health.factors.deviceHealth}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className={styles.cards}>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Total devices</div>
          <div className={styles.cardValue}>{stats.totalDevices}</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Online</div>
          <div className={`${styles.cardValue} ${styles.colorSuccess}`}>
            {stats.onlineCount}
          </div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Offline</div>
          <div className={`${styles.cardValue} ${styles.colorDanger}`}>
            {stats.offlineCount}
          </div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Uptime</div>
          <div className={styles.cardValue}>{onlinePct}%</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Avg latency</div>
          <div className={styles.cardValue}>{stats.avgLatencyMs} ms</div>
        </div>
        {speedStats && (
          <>
            <div className={styles.card}>
              <div className={styles.cardLabel}>Download Speed</div>
              <div className={`${styles.cardValue} ${styles.colorAccent}`}>
                {speedStats.currentDownloadMbps.toFixed(1)} <span className={styles.unit}>Mbps</span>
              </div>
            </div>
            <div className={styles.card}>
              <div className={styles.cardLabel}>Upload Speed</div>
              <div className={`${styles.cardValue} ${styles.colorSuccess}`}>
                {speedStats.currentUploadMbps.toFixed(1)} <span className={styles.unit}>Mbps</span>
              </div>
            </div>
          </>
        )}
      </div>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Traffic (last 24 samples)</h2>
        <div className={styles.trafficChart}>
          {traffic.slice(-24).map((sample) => {
            const total = sample.bytesIn + sample.bytesOut
            const height = Math.max(4, (total / maxTraffic) * 80)
            return (
              <div
                key={sample.timestamp}
                className={`${styles.trafficBar} ${getTrafficBarClass(height)}`}
                title={`${new Date(sample.timestamp).toLocaleTimeString()}: ${(total / 1024).toFixed(1)} KB`}
              />
            )
          })}
        </div>
      </section>
      <p className={styles.updated}>
        Last updated: {new Date(stats.lastUpdated).toLocaleString()}
      </p>
    </div>
  )
}
