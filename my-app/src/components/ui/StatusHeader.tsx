/**
 * StatusHeader — Top-right floating progress + live clock + cactus card
 * matching learn-esp32.vercel.app's exact .status widget.
 */

import { useEffect, useState } from 'react'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

function formatNow(d: Date): { date: string; time: string } {
  const mon = MONTHS[d.getMonth()]
  const day = String(d.getDate()).padStart(2, '0')
  const year = d.getFullYear()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return {
    date: `${mon} ${day}, ${year}`,
    time: `${hh}:${mm}:${ss}`,
  }
}

export function StatusHeader({
  categoryLabel,
  completedCount,
  totalCount,
}: {
  categoryLabel: string
  completedCount: number
  totalCount: number
}) {
  const [clock, setClock] = useState(() => formatNow(new Date()))

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatNow(new Date()))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const pct = totalCount > 0 ? Math.min(100, (completedCount / totalCount) * 100) : 0

  return (
    <section className="status" aria-label="Progress">
      <div className="progress-card">
        <svg viewBox="0 0 40 40" className="progress-icon" aria-hidden="true">
          <path d="M20 10.6c-3.3-2.4-8.2-3.2-14-3v21.2c5.8-.2 10.7.6 14 3 3.3-2.4 8.2-3.2 14-3V7.6c-5.8-.2-10.7.6-14 3zM20 10.6v21.2" />
          <path d="M3 11v21c6.3-.5 12.6.2 17 2.6 4.4-2.4 10.7-3.1 17-2.6V11" />
        </svg>
        <div className="progress-body">
          <span className="progress-label">{categoryLabel}</span>
          <div className="progress-row">
            <span
              className="progress-track"
              role="progressbar"
              aria-label="Progress"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
            >
              <span className="progress-fill" style={{ width: `${pct}%` }} />
            </span>
            <span className="progress-count">
              {completedCount}/{totalCount}
            </span>
          </div>
        </div>
      </div>

      <time className="clock">
        <span id="clock-date">{clock.date}</span>
        <span id="clock-time">{clock.time}</span>
      </time>

      <svg className="status-cactus" viewBox="0 0 30 50" aria-hidden="true">
        <path
          className="cactus"
          d="M15 47V9M18 30h2.5a3.5 3.5 0 0 0 3.5-3.5v-9M12 36H9.5A3.5 3.5 0 0 1 6 32.5V25"
        />
        <path className="cactus-shade" d="M16.6 12v33" />
      </svg>
    </section>
  )
}
