import { useEffect, useMemo, useState } from 'react'
import Checkout from './Checkout'
import './seatSelection.css'

export type SeatSelectionProps = {
  showId: string
  movieTitle: string
  moviePoster?: string
  theatreName: string
  showTime: string
  format: string
  dateLabel: string
  basePrice: number
  user: any
  onBack: () => void
}

type Category = {
  name: string
  rows: string[]
  price: number
}

const COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

function getHolderId(user: any): string {
  if (user?.email) return String(user.email)
  let id = localStorage.getItem('cineseat-guest-id')
  if (!id) {
    id = 'guest-' + Math.random().toString(36).slice(2, 10)
    localStorage.setItem('cineseat-guest-id', id)
  }
  return id
}

function getPreBooked(showId: string): string[] {
  const hash = Math.abs(showId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7))
  const pool = ['A4', 'A5', 'B8', 'C3', 'C4', 'D6', 'D7', 'E2', 'E9', 'F5', 'F6', 'G10', 'H1', 'H2', 'I7', 'J11', 'J12']
  return pool.filter((_, i) => (hash + i * 3) % 4 === 0)
}

export default function SeatSelection({
  showId,
  movieTitle,
  moviePoster,
  theatreName,
  showTime,
  format,
  dateLabel,
  basePrice,
  user,
  onBack,
}: SeatSelectionProps) {
  const holder = useMemo(() => getHolderId(user), [user])

  const categories: Category[] = useMemo(
    () => [
      { name: 'PLATINUM RECLINER', rows: ['A', 'B'], price: Math.max(basePrice + 160, 420) },
      { name: 'GOLD PRIME', rows: ['C', 'D', 'E', 'F', 'G'], price: Math.max(basePrice, 240) },
      { name: 'SILVER CLASSIC', rows: ['H', 'I', 'J'], price: Math.max(basePrice - 50, 170) },
    ],
    [basePrice]
  )

  const preBooked = useMemo(() => getPreBooked(showId), [showId])
  const [booked, setBooked] = useState<string[]>(preBooked)
  const [lockedByOthers, setLockedByOthers] = useState<string[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [lockTimer, setLockTimer] = useState<number>(0)
  const [isLocked, setIsLocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ticketCount, setTicketCount] = useState(2)
  const [notice, setNotice] = useState('')
  const [showCheckout, setShowCheckout] = useState(false)

  const showToast = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 4000)
  }

  // Load live seat statuses from backend
  useEffect(() => {
    fetch(`/api/booking/shows/${encodeURIComponent(showId)}/seats?holder=${encodeURIComponent(holder)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        setBooked(Array.from(new Set([...preBooked, ...(d.booked || [])])))
        setLockedByOthers(d.locked || [])
        if (Array.isArray(d.mine) && d.mine.length) {
          setSelected(d.mine)
          setIsLocked(true)
          setLockTimer(300)
        }
      })
      .catch(() => {})
  }, [showId, holder, preBooked])

  // 5-minute countdown timer
  useEffect(() => {
    if (lockTimer <= 0) {
      if (isLocked) {
        setIsLocked(false)
        setSelected([])
        showToast('Your 5-minute seat hold expired. Please select seats again.')
      }
      return
    }
    const t = setTimeout(() => setLockTimer((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [lockTimer, isLocked])

  const seatPrice = (seatId: string) => {
    const row = seatId[0]
    const cat = categories.find((c) => c.rows.includes(row))
    return cat ? cat.price : basePrice
  }

  const toggleSeat = (seatId: string) => {
    if (booked.includes(seatId) || lockedByOthers.includes(seatId)) return
    setIsLocked(false)
    setSelected((prev) => {
      if (prev.includes(seatId)) return prev.filter((s) => s !== seatId)
      if (prev.length >= 10) {
        showToast('You can select up to 10 seats per booking.')
        return prev
      }
      return [...prev, seatId].sort()
    })
  }

  const pickBestSeats = async () => {
    let latestBooked = booked
    let latestLocked = lockedByOthers
    try {
      const r = await fetch(`/api/booking/shows/${encodeURIComponent(showId)}/seats?holder=${encodeURIComponent(holder)}`)
      if (r.ok) {
        const d = await r.json()
        latestBooked = Array.from(new Set([...preBooked, ...(d.booked || [])]))
        latestLocked = d.locked || []
        setBooked(latestBooked)
        setLockedByOthers(latestLocked)
      }
    } catch {}
    const unavailable = new Set([...latestBooked, ...latestLocked])
    const preferredRows = ['E', 'F', 'D', 'G', 'C', 'B', 'A', 'H', 'I', 'J']
    for (const row of preferredRows) {
      for (let start = 4; start <= 9 - ticketCount; start++) {
        const block = Array.from({ length: ticketCount }, (_, i) => `${row}${start + i}`)
        if (block.every((s) => !unavailable.has(s))) {
          setSelected(block)
          setIsLocked(false)
          showToast(`Best seats selected: ${block.join(', ')}`)
          return
        }
      }
      for (let start = 1; start <= 13 - ticketCount; start++) {
        const block = Array.from({ length: ticketCount }, (_, i) => `${row}${start + i}`)
        if (block.every((s) => !unavailable.has(s))) {
          setSelected(block)
          setIsLocked(false)
          showToast(`Best available seats selected: ${block.join(', ')}`)
          return
        }
      }
    }
    showToast(`Could not find ${ticketCount} adjacent seats.`)
  }

  const lockAndProceed = async () => {
    if (!selected.length) return
    setBusy(true)
    try {
      const r = await fetch(`/api/booking/shows/${encodeURIComponent(showId)}/seats/lock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holder, seats: selected }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.status === 409) {
        showToast(d.message || 'One or more seats were just taken. Refreshing…')
        setLockedByOthers((prev) => Array.from(new Set([...prev, ...(d.conflicts || [])])))
        setSelected((prev) => prev.filter((s) => !(d.conflicts || []).includes(s)))
        return
      }
      if (!r.ok) {
        throw new Error(d.message || 'Could not lock seats')
      }
      setIsLocked(true)
      setLockTimer(d.lockSeconds || 300)
      setShowCheckout(true)
    } catch {
      // Fallback local 5-minute lock if backend isn't restarted yet
      setIsLocked(true)
      setLockTimer(300)
      setShowCheckout(true)
    } finally {
      setBusy(false)
    }
  }

  const handleBack = async () => {
    if (isLocked) {
      try {
        await fetch(
          `/api/booking/shows/${encodeURIComponent(showId)}/seats/lock?holder=${encodeURIComponent(holder)}`,
          { method: 'DELETE' }
        )
      } catch {}
    }
    onBack()
  }

  const total = selected.reduce((sum, s) => sum + seatPrice(s), 0)
  const mins = Math.floor(lockTimer / 60)
  const secs = String(lockTimer % 60).padStart(2, '0')

  if (showCheckout) {
    return (
      <Checkout
        showId={showId}
        movieTitle={movieTitle}
        moviePoster={moviePoster}
        theatreName={theatreName}
        showTime={showTime}
        format={format}
        dateLabel={dateLabel}
        seats={selected}
        seatTotal={total}
        holder={holder}
        initialTimer={lockTimer}
        onBack={() => setShowCheckout(false)}
        onDone={() => {
          setShowCheckout(false)
          onBack()
        }}
      />
    )
  }

  return (
    <div className="ss-shell">
      <header className="ss-nav">
        <button className="ss-backBtn" onClick={handleBack}>
          ← Back to Showtimes
        </button>
        <div className="ss-showInfo">
          <b>{movieTitle}</b>
          <span>
            {theatreName} · {dateLabel} · {showTime} · {format}
          </span>
        </div>
        {isLocked && lockTimer > 0 && (
          <div className="ss-timer">
            🔒 Held {mins}:{secs}
          </div>
        )}
      </header>

      <main className="ss-layout">
        {/* Premium left movie summary card */}
        <aside className="ss-sidebar">
          <div className="ss-movieCard">
            {moviePoster && (
              <div className="ss-movieThumb">
                <img src={moviePoster} alt={movieTitle} />
                <span className="ss-formatBadge">{format}</span>
              </div>
            )}
            <div className="ss-movieDetails">
              <h3>{movieTitle}</h3>
              <p>{theatreName}</p>
              <div className="ss-showPills">
                <span>{dateLabel}</span>
                <span>{showTime}</span>
              </div>
            </div>
          </div>

          <div className="ss-summaryCard">
            <div className="ss-summaryRow">
              <span>Selected Seats</span>
              <b>{selected.length ? selected.join(', ') : 'None'}</b>
            </div>
            <div className="ss-summaryRow">
              <span>Tickets</span>
              <b>{selected.length} ×</b>
            </div>
            <div className="ss-summaryRow total">
              <span>Subtotal</span>
              <b>₹{total}</b>
            </div>
            <button
              className="ss-proceedBtn full"
              disabled={!selected.length || busy}
              onClick={lockAndProceed}
            >
              {busy
                ? 'Locking…'
                : isLocked
                  ? `Checkout · ₹${total} →`
                  : `Lock Seats · ₹${total} →`}
            </button>
            {selected.length > 0 && (
              <button
                className="ss-clearBtn"
                onClick={() => {
                  setIsLocked(false)
                  setSelected([])
                }}
              >
                Clear selection
              </button>
            )}
          </div>
        </aside>

        {/* Right cinema seat map stage */}
        <section className="ss-stage">
          <div className="ss-toolbar">
            <div className="ss-qty">
              <span>Seats:</span>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  className={ticketCount === n ? 'on' : ''}
                  onClick={() => setTicketCount(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <button className="ss-bestBtn" onClick={pickBestSeats}>
              ✨ Pick Best Seats
            </button>
          </div>

          <div className="ss-screenWrap">
            <div className="ss-screenCurve" />
            <span>ALL EYES THIS WAY</span>
          </div>

          <div className="ss-map">
            {categories.map((cat) => (
              <div key={cat.name} className="ss-category">
                <div className="ss-catHead">
                  <span>{cat.name}</span>
                  <b>₹{cat.price}</b>
                </div>
                {cat.rows.map((row) => (
                  <div key={row} className="ss-row">
                    <span className="ss-rowLabel">{row}</span>
                    <div className="ss-seats">
                      {COLS.map((col) => {
                        const id = `${row}${col}`
                        const isBooked = booked.includes(id)
                        const isOther = lockedByOthers.includes(id)
                        const isSel = selected.includes(id)
                        const isSweet =
                          ['D', 'E', 'F'].includes(row) &&
                          col >= 5 &&
                          col <= 8 &&
                          !isBooked &&
                          !isOther &&
                          !isSel
                        return (
                          <button
                            key={id}
                            disabled={isBooked || isOther}
                            onClick={() => toggleSeat(id)}
                            title={`${id} · ₹${cat.price}`}
                            className={
                              'ss-seat' +
                              (col === 6 ? ' aisleAfter' : '') +
                              (isBooked ? ' booked' : '') +
                              (isOther ? ' locked' : '') +
                              (isSel ? ' selected' : '') +
                              (isSweet ? ' sweet' : '')
                            }
                          >
                            {col}
                          </button>
                        )
                      })}
                    </div>
                    <span className="ss-rowLabel">{row}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="ss-legend">
            <span><i className="box avail" /> Available</span>
            <span><i className="box sweet" /> Best View</span>
            <span><i className="box sel" /> Selected</span>
            <span><i className="box lock" /> Held by other</span>
            <span><i className="box book" /> Booked</span>
          </div>
        </section>
      </main>

      {notice && <div className="ss-toast">{notice}</div>}
    </div>
  )
}
