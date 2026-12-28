import { useEffect, useMemo, useState } from 'react'
import './myBookings.css'

type BookingRecord = {
  id: number
  bookingCode: string
  showId: string
  movieTitle: string
  theatreName: string
  showTime: string
  format: string
  dateLabel: string
  seatsCsv: string
  foodSummary?: string
  grandTotal: number
  convenienceFee: number
  paymentMethod: string
  status: string
  createdAt?: string
}

function getHolderId(user: any): string {
  if (user?.email) return String(user.email)
  return localStorage.getItem('cineseat-guest-id') || ''
}

function QrMatrix({ code, size = 132 }: { code: string; size?: number }) {
  const cells = 15
  const grid = useMemo(() => {
    let seed = 0
    for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) >>> 0
    const out: boolean[] = []
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inFinder =
          (r < 4 && c < 4) ||
          (r < 4 && c >= cells - 4) ||
          (r >= cells - 4 && c < 4)
        if (inFinder) {
          const lr = r >= cells - 4 ? r - (cells - 4) : r
          const lc = c >= cells - 4 ? c - (cells - 4) : c
          out.push(lr === 0 || lr === 3 || lc === 0 || lc === 3 || (lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2))
        } else {
          seed = (seed * 1664525 + 1013904223) >>> 0
          out.push((seed & 1) === 1)
        }
      }
    }
    return out
  }, [code])

  const cellSize = size / cells
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mb-qr">
      <rect width={size} height={size} rx="8" fill="#ffffff" />
      {grid.map((on, i) => {
        if (!on) return null
        const r = Math.floor(i / cells)
        const c = i % cells
        return (
          <rect
            key={i}
            x={c * cellSize + 1}
            y={r * cellSize + 1}
            width={cellSize - 1.2}
            height={cellSize - 1.2}
            rx="1"
            fill="#0b0b10"
          />
        )
      })}
    </svg>
  )
}

export default function MyBookings({
  user,
  onBack,
}: {
  user: any
  onBack: () => void
}) {
  const holder = useMemo(() => getHolderId(user), [user])
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [filter, setFilter] = useState<'ALL' | 'CONFIRMED' | 'CANCELLED'>('ALL')
  const [activeTicket, setActiveTicket] = useState<BookingRecord | null>(null)
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null)
  const [cancelDone, setCancelDone] = useState<{ code: string; refundAmount: number; refundPercent: number; seats: string } | null>(null)
  const [cancelBusy, setCancelBusy] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  const getPolicy = (b: BookingRecord) => {
    let hours = 24
    try {
      const year = new Date().getFullYear()
      const parsed = new Date(`${b.dateLabel} ${year} ${b.showTime}`)
      if (!Number.isNaN(parsed.getTime())) {
        hours = (parsed.getTime() - Date.now()) / 3600000
      }
    } catch {}
    const refundableBase = Math.max(0, b.grandTotal - b.convenienceFee)
    const allowed = hours >= 6
    const percent = hours < 6 ? 0 : hours < 8 ? 50 : hours < 24 ? 75 : 100
    const refundAmount = Math.round(refundableBase * (percent / 100))
    return { hours, allowed, percent, refundAmount, refundableBase }
  }

  const showToast = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 4000)
  }

  useEffect(() => {
    if (!holder) {
      setLoading(false)
      return
    }
    fetch(`/api/booking/bookings?holder=${encodeURIComponent(holder)}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setBookings(d)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [holder])

  const visible = useMemo(
    () =>
      bookings.filter((b) =>
        filter === 'ALL' ? true : b.status?.toUpperCase() === filter
      ),
    [bookings, filter]
  )

  const openCancelModal = (b: BookingRecord) => {
    setCancelError('')
    setCancelDone(null)
    setCancelTarget(b)
  }

  const confirmCancelBooking = async (b: BookingRecord) => {
    setCancelBusy(true)
    setCancelError('')
    try {
      const r = await fetch(`/api/booking/bookings/${encodeURIComponent(b.bookingCode)}/cancel`, {
        method: 'POST',
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setCancelError(d.message || 'Could not cancel booking.')
        return
      }
      setBookings((prev) =>
        prev.map((x) => (x.bookingCode === b.bookingCode ? { ...x, status: 'CANCELLED' } : x))
      )
      if (activeTicket?.bookingCode === b.bookingCode) {
        setActiveTicket({ ...b, status: 'CANCELLED' })
      }
      setCancelDone({
        code: b.bookingCode,
        refundAmount: d.refundAmount ?? getPolicy(b).refundAmount,
        refundPercent: d.refundPercent ?? getPolicy(b).percent,
        seats: b.seatsCsv,
      })
    } catch {
      setCancelError('Could not reach booking-service on port 8093.')
    } finally {
      setCancelBusy(false)
    }
  }

  const downloadTicket = (b: BookingRecord) => {
    const content = [
      '=== CINESEAT E-TICKET ===',
      `Booking ID : ${b.bookingCode}`,
      `Movie      : ${b.movieTitle}`,
      `Theatre    : ${b.theatreName}`,
      `Date       : ${b.dateLabel}`,
      `Showtime   : ${b.showTime} (${b.format})`,
      `Seats      : ${b.seatsCsv}`,
      b.foodSummary ? `Food       : ${b.foodSummary}` : null,
      `Paid       : Rs. ${b.grandTotal} (${b.paymentMethod})`,
      `Status     : ${b.status}`,
      '=========================',
    ]
      .filter(Boolean)
      .join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${b.bookingCode}.txt`
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Downloaded ticket ${b.bookingCode}.txt`)
  }

  const shareTicket = (b: BookingRecord) => {
    const text = `CineSeat Ticket ${b.bookingCode}: ${b.movieTitle} at ${b.theatreName} on ${b.dateLabel}, ${b.showTime} · Seats ${b.seatsCsv}`
    if (navigator.share) {
      navigator.share({ title: b.movieTitle, text }).catch(() => {})
    } else {
      navigator.clipboard?.writeText(text)
      showToast('Ticket details copied to clipboard!')
    }
  }

  return (
    <div className="mb-shell">
      <header className="mb-nav">
        <button className="mb-backBtn" onClick={onBack}>
          ← Back to Home
        </button>
        <b>My Tickets & QR Passes</b>
        <span className="mb-count">{bookings.length} total</span>
      </header>

      <main className="mb-main">
        <div className="mb-tabs">
          {(['ALL', 'CONFIRMED', 'CANCELLED'] as const).map((t) => (
            <button
              key={t}
              className={filter === t ? 'on' : ''}
              onClick={() => setFilter(t)}
            >
              {t === 'ALL' ? 'All Bookings' : t === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="mb-empty">Loading your tickets…</p>
        ) : visible.length === 0 ? (
          <div className="mb-empty">
            <h3>No bookings yet</h3>
            <p>Book a movie or event to get your instant QR e-ticket here.</p>
          </div>
        ) : (
          <div className="mb-grid">
            {visible.map((b) => {
              const policy = getPolicy(b)
              const isPast = b.status === 'CONFIRMED' && policy.hours < 0
              const badgeLabel = isPast ? 'COMPLETED' : b.status
              return (
              <article
                key={b.bookingCode}
                className={'mb-ticket' + (b.status === 'CANCELLED' ? ' is-cancelled' : isPast ? ' is-past' : '')}
              >
                <div className="mb-ticketLeft">
                  <div className="mb-topRow">
                    <span className={'mb-status ' + (isPast ? 'completed' : b.status.toLowerCase())}>{badgeLabel}</span>
                    <span className="mb-code">{b.bookingCode}</span>
                  </div>
                  <h3>{b.movieTitle}</h3>
                  <p className="mb-venue">{b.theatreName}</p>
                  <p className="mb-when">
                    {b.dateLabel} · {b.showTime} ({b.format})
                  </p>
                  <div className="mb-metaRow">
                    <span>
                      Seats: <b>{b.seatsCsv}</b>
                    </span>
                    <span>
                      Paid: <b>₹{b.grandTotal}</b>
                    </span>
                  </div>
                  {b.foodSummary && <p className="mb-food">🍿 {b.foodSummary}</p>}

                  <div className="mb-actions">
                    <button className="mb-btnPrimary" onClick={() => setActiveTicket(b)}>
                      QR Ticket
                    </button>
                    <button onClick={() => downloadTicket(b)}>Download</button>
                    <button onClick={() => shareTicket(b)}>Share</button>
                    {b.status === 'CONFIRMED' && !isPast && (
                      <button className="danger" onClick={() => openCancelModal(b)}>
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                <div className="mb-ticketRight" onClick={() => setActiveTicket(b)}>
                  <QrMatrix code={b.bookingCode} size={94} />
                  <small>{isPast ? 'Show completed' : 'Scan at entry'}</small>
                </div>
              </article>
              )
            })}
          </div>
        )}
      </main>

      {/* Full QR Ticket Modal */}
      {activeTicket && (
        <div className="mb-modalBackdrop" onClick={() => setActiveTicket(null)}>
          <div className="mb-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mb-modalHead">
              <span>{activeTicket.bookingCode}</span>
              <button onClick={() => setActiveTicket(null)}>✕</button>
            </div>
            <h2>{activeTicket.movieTitle}</h2>
            <p className="mb-modalSub">
              {activeTicket.theatreName}
              <br />
              {activeTicket.dateLabel} · {activeTicket.showTime} ({activeTicket.format})
            </p>
            <div className="mb-modalQr">
              <QrMatrix code={activeTicket.bookingCode} size={172} />
            </div>
            <div className="mb-modalMeta">
              <div>
                <span>Seats</span>
                <b>{activeTicket.seatsCsv}</b>
              </div>
              <div>
                <span>Total Paid</span>
                <b>₹{activeTicket.grandTotal}</b>
              </div>
            </div>
            <div className="mb-modalBtns">
              <button className="mb-btnPrimary" onClick={() => downloadTicket(activeTicket)}>
                Download Ticket
              </button>
              <button onClick={() => shareTicket(activeTicket)}>Share</button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Cancel & Refund Modal */}
      {cancelTarget && (() => {
        const policy = getPolicy(cancelTarget)
        return (
          <div className="mb-modalBackdrop" onClick={() => setCancelTarget(null)}>
            <div className="mb-modal mb-cancelModal" onClick={(e) => e.stopPropagation()}>
              {cancelDone ? (
                <div className="mb-cancelSuccess">
                  <div className="mb-refundIcon">✓</div>
                  <span className="mb-refundTag">CANCELLED & REFUND INITIATED</span>
                  <h2>₹{cancelDone.refundAmount} Refund</h2>
                  <p className="mb-modalSub">
                    Booking <b>{cancelDone.code}</b> ({cancelDone.refundPercent}% refund) has been cancelled.
                    Seats <b>{cancelDone.seats}</b> are now released for others.
                  </p>
                  <button className="mb-btnPrimary full" onClick={() => setCancelTarget(null)}>
                    Done
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-modalHead">
                    <span className="mb-warnTag">CANCELLATION & REFUND</span>
                    <button onClick={() => setCancelTarget(null)}>✕</button>
                  </div>
                  <h2>Cancel {cancelTarget.movieTitle}?</h2>
                  <p className="mb-modalSub">
                    {cancelTarget.dateLabel} · {cancelTarget.showTime} · Seats {cancelTarget.seatsCsv}
                  </p>

                  <div className="mb-policyGrid">
                    <div className={policy.hours >= 24 ? 'cur' : ''}><b>&gt; 24h</b><span>100%</span></div>
                    <div className={policy.hours >= 8 && policy.hours < 24 ? 'cur' : ''}><b>8–24h</b><span>75%</span></div>
                    <div className={policy.hours >= 6 && policy.hours < 8 ? 'cur' : ''}><b>6–8h</b><span>50%</span></div>
                    <div className={policy.hours < 6 ? 'cur blocked' : ''}><b>&lt; 6h</b><span>No Cancel</span></div>
                  </div>

                  <div className="mb-refundBreakdown">
                    <div><span>Amount Paid</span><b>₹{cancelTarget.grandTotal}</b></div>
                    <div><span>Convenience Fee (non-refundable)</span><b>−₹{cancelTarget.convenienceFee}</b></div>
                    <div><span>Refund Tier</span><b>{policy.percent}%</b></div>
                    <div className="total"><span>You Receive</span><b>₹{policy.refundAmount}</b></div>
                  </div>

                  {!policy.allowed && (
                    <p className="mb-cancelError">
                      Less than 6 hours remain before showtime. Cancellation is no longer allowed.
                    </p>
                  )}
                  {cancelError && <p className="mb-cancelError">{cancelError}</p>}

                  <div className="mb-modalBtns">
                    <button onClick={() => setCancelTarget(null)}>Keep Ticket</button>
                    <button
                      className="mb-btnDanger"
                      disabled={!policy.allowed || cancelBusy}
                      onClick={() => confirmCancelBooking(cancelTarget)}
                    >
                      {cancelBusy ? 'Cancelling…' : policy.allowed ? `Cancel · Refund ₹${policy.refundAmount}` : 'Unavailable (<6h)'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )
      })()}

      {notice && <div className="mb-toast">{notice}</div>}
    </div>
  )
}
