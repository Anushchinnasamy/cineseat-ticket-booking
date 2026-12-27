import { useEffect, useMemo, useState } from 'react'
import './adminPortal.css'

type Booking = {
  id: number
  bookingCode: string
  movieTitle: string
  theatreName: string
  showTime: string
  dateLabel: string
  holder: string
  seatsCsv: string
  grandTotal: number
  paymentMethod: string
  status: string
}

type UserRow = {
  id: number
  name: string
  email: string
  mobile: string
  role: string
}

type OfferItem = {
  id: string
  code: string
  title: string
  rule: string
  active: boolean
}

const DEFAULT_OFFERS: OfferItem[] = [
  { id: '1', code: 'CINE150', title: 'Flat ₹150 off', rule: 'Min order ₹300', active: true },
  { id: '2', code: 'WEEKEND20', title: '20% cashback', rule: 'Max discount ₹200', active: true },
  { id: '3', code: 'POPCORN', title: '₹100 off F&B', rule: 'Min food ₹150', active: true },
]

export default function AdminPortal() {
  const [admin, setAdmin] = useState<any>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cineseat-admin') || 'null')
      return saved?.role === 'ADMIN' ? saved : null
    } catch {
      return null
    }
  })
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [tab, setTab] = useState<'overview' | 'bookings' | 'users' | 'offers'>('overview')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [users, setUsers] = useState<UserRow[]>([])
  const [bookingQuery, setBookingQuery] = useState('')
  const [bookingStatus, setBookingStatus] = useState<'ALL' | 'CONFIRMED' | 'CANCELLED'>('ALL')
  const [offers, setOffers] = useState<OfferItem[]>(DEFAULT_OFFERS)
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [sysHealth, setSysHealth] = useState<any>(null)
  const [newCode, setNewCode] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [notice, setNotice] = useState('')

  const toast = (m: string) => {
    setNotice(m)
    setTimeout(() => setNotice(''), 3500)
  }

  const refreshAll = () => {
    fetch('/api/admin/bookings')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setBookings(d)
      })
      .catch(() => {})
    fetch('/api/admin/users')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setUsers(d)
      })
      .catch(() => {})
    fetch('/api/admin/offers')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d) && d.length) setOffers(d.map((o: any) => ({ ...o, id: String(o.id) })))
      })
      .catch(() => {})
    fetch('/api/admin/audit')
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setAuditLogs(d)
      })
      .catch(() => {})
    fetch('/api/booking/system/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setSysHealth(d)
      })
      .catch(() => {})
  }

  useEffect(() => {
    if (!admin) return
    refreshAll()
  }, [admin])

  const loginAdmin = async (e: any) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(d.message || 'Invalid credentials.')
        return
      }
      if (d.user?.role !== 'ADMIN') {
        setError('Access denied. Admin privileges required.')
        return
      }
      setAdmin(d.user)
      localStorage.setItem('cineseat-admin', JSON.stringify(d.user))
      if (d.accessToken) localStorage.setItem('cineseat-admin-token', d.accessToken)
    } catch {
      setError('Could not reach auth-service on port 8091.')
    } finally {
      setBusy(false)
    }
  }

  const logoutAdmin = () => {
    localStorage.removeItem('cineseat-admin')
    localStorage.removeItem('cineseat-admin-token')
    localStorage.removeItem('cineseat-user')
    localStorage.removeItem('cineseat-token')
    setAdmin(null)
    setEmail('')
    setPassword('')
    if (window.location.pathname === '/') window.location.reload()
  }

  const forceRefund = async (code: string) => {
    try {
      const r = await fetch(`/api/admin/bookings/${encodeURIComponent(code)}/refund?actor=${encodeURIComponent(admin?.email || 'admin')}`, {
        method: 'POST',
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        toast(d.message || 'Refund failed.')
        return
      }
      setBookings((prev) => prev.map((b) => (b.bookingCode === code ? { ...b, status: 'CANCELLED' } : b)))
      toast(d.message || 'Full admin refund processed.')
    } catch {
      toast('Could not reach booking-service on port 8093.')
    }
  }

  const confirmed = useMemo(() => bookings.filter((b) => b.status === 'CONFIRMED'), [bookings])
  const cancelled = useMemo(() => bookings.filter((b) => b.status === 'CANCELLED'), [bookings])
  const revenue = useMemo(() => confirmed.reduce((s, b) => s + (b.grandTotal || 0), 0), [confirmed])

  const movieRevenue = useMemo(() => {
    const map: Record<string, number> = {}
    confirmed.forEach((b) => {
      map[b.movieTitle] = (map[b.movieTitle] || 0) + (b.grandTotal || 0)
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [confirmed])

  const maxRev = movieRevenue[0]?.[1] || 1

  const filteredBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          (bookingStatus === 'ALL' || b.status === bookingStatus) &&
          (b.bookingCode + ' ' + b.movieTitle + ' ' + b.holder + ' ' + b.theatreName)
            .toLowerCase()
            .includes(bookingQuery.toLowerCase())
      ),
    [bookings, bookingQuery, bookingStatus]
  )

  if (!admin) {
    return (
      <div className="ad-loginShell">
        <form className="ad-loginCard" onSubmit={loginAdmin}>
          <div className="ad-brand">
            <span className="ad-mark">▶</span>
            <span>Cine<em>Seat</em></span>
          </div>
          <span className="ad-lockTag">RESTRICTED · ADMIN PORTAL</span>
          <h1>Admin Sign In</h1>
          <p className="ad-loginSub">
            Authorized platform administrators only. Normal users cannot access this portal.
          </p>

          <label>Admin email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@cineseat.in"
          />

          <label>Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter admin password"
          />

          {error && <p className="ad-error">{error}</p>}

          <button className="ad-btnPrimary" disabled={busy}>
            {busy ? 'Verifying…' : 'Sign In to Admin Console →'}
          </button>

          <a className="ad-backHome" href="/">
            ← Return to CineSeat
          </a>
        </form>
      </div>
    )
  }

  return (
    <div className="ad-shell">
      <header className="ad-nav">
        <div className="ad-brand">
          <span className="ad-mark">▶</span>
          <span>Cine<em>Seat</em> <small>Admin</small></span>
        </div>
        <div className="ad-navRight">
          <button className="ad-refresh" onClick={refreshAll}>↻ Refresh Data</button>
          <span className="ad-adminPill">{admin.email}</span>
          <button className="ad-logout" onClick={logoutAdmin}>Sign out</button>
        </div>
      </header>

      <main className="ad-main">
        <div className="ad-tabs">
          {(['overview', 'bookings', 'users', 'offers'] as const).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'overview'
                ? 'Overview & Analytics'
                : t === 'bookings'
                  ? `Bookings (${bookings.length})`
                  : t === 'users'
                    ? `Users (${users.length})`
                    : `Offers (${offers.length})`}
            </button>
          ))}
        </div>

        <section className="ad-kpis">
          <div className="ad-kpi"><span>Gross Revenue</span><b>₹{revenue.toLocaleString('en-IN')}</b></div>
          <div className="ad-kpi"><span>Confirmed Bookings</span><b>{confirmed.length}</b></div>
          <div className="ad-kpi"><span>Registered Users</span><b>{users.length}</b></div>
          <div className="ad-kpi"><span>Refunded / Cancelled</span><b>{cancelled.length}</b></div>
        </section>

        {tab === 'overview' && (
          <div className="ad-twoCol">
            <section className="ad-panel">
              <h2>Top Revenue by Movie / Event</h2>
              {movieRevenue.length === 0 ? (
                <p className="ad-empty">Revenue bars will appear as bookings come in.</p>
              ) : (
                <div className="ad-bars">
                  {movieRevenue.map(([title, amt]) => (
                    <div key={title} className="ad-barRow">
                      <div className="ad-barHead">
                        <b>{title}</b>
                        <span>₹{amt.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="ad-barTrack">
                        <i style={{ width: `${Math.round((amt * 100) / maxRev)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="ad-panel">
              <h2>Platform Services & Hardening</h2>
              <div className="ad-list">
                <div className="ad-service"><i className="ok" /><b>auth-service</b><span>Port 8091 · Users, OTP, JWT</span></div>
                <div className="ad-service"><i className="ok" /><b>catalog-service</b><span>Port 8092 · Movies, Events, Reviews</span></div>
                <div className="ad-service"><i className="ok" /><b>booking-service</b><span>Port 8093 · Outbox: {sysHealth?.pendingOutboxEvents ?? 0} pending · Active Locks: {sysHealth?.activeLocks ?? 0} · Rate limit: {sysHealth?.rateLimitActive ? 'ON (120/m)' : '—'}</span></div>
                <div className="ad-service"><i className="ok" /><b>admin-service</b><span>Port 8095 · Offers, Audit Logs: {auditLogs.length}</span></div>
              </div>
            </section>
          </div>
        )}

        {tab === 'bookings' && (
          <section className="ad-panel">
            <div className="ad-panelHeadRow">
              <h2>All Bookings & Admin Refunds</h2>
              <div className="ad-filterControls">
                <input
                  value={bookingQuery}
                  onChange={(e) => setBookingQuery(e.target.value)}
                  placeholder="Search code, movie, user…"
                />
                <select value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value as any)}>
                  <option value="ALL">All</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <p className="ad-empty">No matching bookings found.</p>
            ) : (
              <div className="ad-list">
                {filteredBookings.map((b) => (
                  <div key={b.bookingCode} className="ad-row">
                    <div>
                      <b>{b.bookingCode} · {b.movieTitle}</b>
                      <span>{b.holder} · {b.theatreName} · {b.dateLabel} {b.showTime} · Seats {b.seatsCsv}</span>
                    </div>
                    <div className="ad-rowRight">
                      <b>₹{b.grandTotal}</b>
                      <span className={'ad-status ' + b.status.toLowerCase()}>{b.status}</span>
                      {b.status === 'CONFIRMED' && (
                        <button className="ad-forceBtn" onClick={() => forceRefund(b.bookingCode)}>
                          Force Refund
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'users' && (
          <section className="ad-panel">
            <h2>Registered Users Directory</h2>
            {users.length === 0 ? (
              <p className="ad-empty">No users returned. Restart auth-service (port 8091) to enable /api/auth/users.</p>
            ) : (
              <div className="ad-list">
                {users.map((u) => (
                  <div key={u.id} className="ad-row">
                    <div>
                      <b>{u.name}</b>
                      <span>{u.email} · {u.mobile || 'No mobile'}</span>
                    </div>
                    <span className={'ad-role ' + (u.role || 'CUSTOMER').toLowerCase()}>
                      {u.role || 'CUSTOMER'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'offers' && (
          <section className="ad-panel">
            <h2>Global Coupon Offers</h2>
            <form
              className="ad-offerForm"
              onSubmit={async (e) => {
                e.preventDefault()
                if (!newCode.trim() || !newTitle.trim()) {
                  toast('Please enter both a coupon code and title.')
                  return
                }
                const payload = { code: newCode.trim().toUpperCase(), title: newTitle.trim(), rule: 'Custom promo', active: true }
                try {
                  const r = await fetch(`/api/admin/offers?actor=${encodeURIComponent(admin?.email || 'admin')}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                  })
                  const d = await r.json().catch(() => ({}))
                  if (!r.ok) {
                    toast(d.message || 'Could not add offer (code may already exist).')
                    return
                  }
                  setOffers((p) => [{ ...d, id: String(d.id) }, ...p])
                  setNewCode('')
                  setNewTitle('')
                  toast(`Offer ${d.code} added!`)
                } catch {
                  toast('Could not reach admin-service on port 8095.')
                }
              }}
            >
              <input required value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="Code (e.g. FEST50)" />
              <input required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Title (e.g. ₹50 off)" />
              <button type="submit">+ Add Offer</button>
            </form>
            <div className="ad-list">
              {offers.map((o) => (
                <div key={o.id} className="ad-row">
                  <div>
                    <b>{o.code} — {o.title}</b>
                    <span>{o.rule}</span>
                  </div>
                  <button
                    className={o.active ? 'ad-toggle on' : 'ad-toggle'}
                    onClick={async () => {
                      setOffers((prev) => prev.map((x) => (x.id === o.id ? { ...x, active: !x.active } : x)))
                      try {
                        await fetch(`/api/admin/offers/${encodeURIComponent(o.id)}/toggle?actor=${encodeURIComponent(admin?.email || 'admin')}`, {
                          method: 'PATCH',
                        })
                      } catch {}
                      toast(`Offer ${o.code} ${o.active ? 'paused' : 'activated'}.`)
                    }}
                  >
                    {o.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {notice && <div className="ad-toast">{notice}</div>}
    </div>
  )
}
