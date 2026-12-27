import { useEffect, useState } from 'react'
import './partnerDashboard.css'

type Theatre = {
  id: number
  name: string
  city: string
  area: string
  screens: number
  seatsPerScreen: number
  status: string
}

type Show = {
  id: number
  theatreId: number
  theatreName: string
  movieTitle: string
  format: string
  showDate: string
  showTime: string
  price: number
  bookedSeats: number
  totalSeats: number
}

const SEED_THEATRES: Theatre[] = [
  { id: 1, name: 'Sathyam Cinemas (SPI)', city: 'Chennai', area: 'Royapettah', screens: 6, seatsPerScreen: 120, status: 'ACTIVE' },
  { id: 2, name: 'PVR: Grand Mall', city: 'Chennai', area: 'Velachery', screens: 5, seatsPerScreen: 120, status: 'ACTIVE' },
  { id: 3, name: 'Luxe Cinemas', city: 'Chennai', area: 'Phoenix Marketcity', screens: 8, seatsPerScreen: 120, status: 'ACTIVE' },
]

const SEED_SHOWS: Show[] = [
  { id: 1, theatreId: 1, theatreName: 'Sathyam Cinemas (SPI)', movieTitle: 'Jailer 2', format: 'Dolby Atmos', showDate: '28 Dec 2026', showTime: '07:15 PM', price: 260, bookedSeats: 96, totalSeats: 120 },
  { id: 2, theatreId: 2, theatreName: 'PVR: Grand Mall', movieTitle: 'King', format: 'IMAX', showDate: '28 Dec 2026', showTime: '04:45 PM', price: 380, bookedSeats: 82, totalSeats: 120 },
  { id: 3, theatreId: 3, theatreName: 'Luxe Cinemas', movieTitle: 'Avengers: Doomsday', format: '4DX', showDate: '28 Dec 2026', showTime: '10:30 PM', price: 420, bookedSeats: 108, totalSeats: 120 },
  { id: 4, theatreId: 1, theatreName: 'Sathyam Cinemas (SPI)', movieTitle: 'Karuppu', format: '2D', showDate: '29 Dec 2026', showTime: '01:30 PM', price: 190, bookedSeats: 54, totalSeats: 120 },
]

export default function PartnerDashboard({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<'overview' | 'theatres' | 'shows'>('overview')
  const [theatres, setTheatres] = useState<Theatre[]>(SEED_THEATRES)
  const [shows, setShows] = useState<Show[]>(SEED_SHOWS)
  const [notice, setNotice] = useState('')

  const [tName, setTName] = useState('')
  const [tArea, setTArea] = useState('')
  const [tScreens, setTScreens] = useState(4)

  const [sMovie, setSMovie] = useState('')
  const [sFormat, setSFormat] = useState('Dolby Atmos')
  const [sDate, setSDate] = useState('29 Dec 2026')
  const [sTime, setSTime] = useState('07:30 PM')
  const [sPrice, setSPrice] = useState(260)

  const toast = (m: string) => {
    setNotice(m)
    setTimeout(() => setNotice(''), 3500)
  }

  useEffect(() => {
    fetch('/api/partner/dashboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        if (Array.isArray(d.theatres) && d.theatres.length) setTheatres(d.theatres)
        if (Array.isArray(d.shows) && d.shows.length) setShows(d.shows)
      })
      .catch(() => {})
  }, [])

  const totalBooked = shows.reduce((a, s) => a + s.bookedSeats, 0)
  const totalCap = shows.reduce((a, s) => a + s.totalSeats, 0)
  const totalRevenue = shows.reduce((a, s) => a + s.bookedSeats * s.price, 0)
  const avgOcc = totalCap ? Math.round((totalBooked * 100) / totalCap) : 0

  const addTheatre = async (e: any) => {
    e.preventDefault()
    if (!tName.trim()) return
    const payload = { name: tName.trim(), city: 'Chennai', area: tArea.trim() || 'City Center', screens: tScreens, seatsPerScreen: 120 }
    try {
      const r = await fetch('/api/partner/theatres', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (r.ok) {
        const saved = await r.json()
        setTheatres((p) => [...p, saved])
      } else {
        setTheatres((p) => [...p, { id: Date.now(), ...payload, status: 'ACTIVE' }])
      }
    } catch {
      setTheatres((p) => [...p, { id: Date.now(), ...payload, status: 'ACTIVE' }])
    }
    setTName('')
    setTArea('')
    toast('Theatre added successfully!')
  }

  const removeTheatre = async (id: number) => {
    setTheatres((p) => p.filter((t) => t.id !== id))
    try {
      await fetch(`/api/partner/theatres/${id}`, { method: 'DELETE' })
    } catch {}
    toast('Theatre removed.')
  }

  const addShow = async (e: any) => {
    e.preventDefault()
    if (!sMovie.trim()) return
    const th = theatres[0]
    const payload = {
      theatreId: th?.id || 1,
      theatreName: th?.name || 'Sathyam Cinemas',
      movieTitle: sMovie.trim(),
      format: sFormat,
      showDate: sDate,
      showTime: sTime,
      price: sPrice,
      bookedSeats: 0,
      totalSeats: 120,
    }
    try {
      const r = await fetch('/api/partner/shows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (r.ok) {
        const saved = await r.json()
        setShows((p) => [...p, saved])
      } else {
        setShows((p) => [...p, { id: Date.now(), ...payload }])
      }
    } catch {
      setShows((p) => [...p, { id: Date.now(), ...payload }])
    }
    setSMovie('')
    toast('Show added to schedule!')
  }

  const removeShow = async (id: number) => {
    setShows((p) => p.filter((s) => s.id !== id))
    try {
      await fetch(`/api/partner/shows/${id}`, { method: 'DELETE' })
    } catch {}
    toast('Show removed.')
  }

  return (
    <div className="pd-shell">
      <header className="pd-nav">
        <button className="pd-back" onClick={onBack}>← Back to Home</button>
        <b>Theatre Partner Studio</b>
        <span className="pd-badge">partner-service :8094</span>
      </header>

      <main className="pd-main">
        <div className="pd-tabs">
          {(['overview', 'theatres', 'shows'] as const).map((t) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
              {t === 'overview' ? 'Overview & Revenue' : t === 'theatres' ? `Theatres (${theatres.length})` : `Shows (${shows.length})`}
            </button>
          ))}
        </div>

        {/* KPI Cards */}
        <section className="pd-kpis">
          <div className="pd-kpi"><span>Total Revenue</span><b>₹{totalRevenue.toLocaleString('en-IN')}</b></div>
          <div className="pd-kpi"><span>Tickets Sold</span><b>{totalBooked}</b></div>
          <div className="pd-kpi"><span>Avg Occupancy</span><b>{avgOcc}%</b></div>
          <div className="pd-kpi"><span>Active Theatres</span><b>{theatres.length}</b></div>
        </section>

        {tab === 'overview' && (
          <section className="pd-panel">
            <h2>Live Show Occupancy</h2>
            <div className="pd-occList">
              {shows.map((s) => {
                const pct = s.totalSeats ? Math.round((s.bookedSeats * 100) / s.totalSeats) : 0
                return (
                  <div key={s.id} className="pd-occRow">
                    <div>
                      <b>{s.movieTitle}</b>
                      <span>{s.theatreName} · {s.showDate} · {s.showTime} ({s.format})</span>
                    </div>
                    <div className="pd-barWrap">
                      <div className="pd-barTrack"><i style={{ width: `${pct}%` }} /></div>
                      <small>{s.bookedSeats}/{s.totalSeats} ({pct}%)</small>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {tab === 'theatres' && (
          <section className="pd-panel">
            <h2>Add Theatre</h2>
            <form className="pd-form" onSubmit={addTheatre}>
              <input value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Theatre name" required />
              <input value={tArea} onChange={(e) => setTArea(e.target.value)} placeholder="Area (e.g. Velachery)" />
              <input type="number" min={1} value={tScreens} onChange={(e) => setTScreens(Number(e.target.value))} />
              <button type="submit">+ Add Theatre</button>
            </form>
            <div className="pd-list">
              {theatres.map((t) => (
                <div key={t.id} className="pd-item">
                  <div>
                    <b>{t.name}</b>
                    <span>{t.area}, {t.city} · {t.screens} screens · {t.seatsPerScreen} seats/screen</span>
                  </div>
                  <button className="danger" onClick={() => removeTheatre(t.id)}>Delete</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'shows' && (
          <section className="pd-panel">
            <h2>Schedule New Show</h2>
            <form className="pd-form" onSubmit={addShow}>
              <input value={sMovie} onChange={(e) => setSMovie(e.target.value)} placeholder="Movie title" required />
              <select value={sFormat} onChange={(e) => setSFormat(e.target.value)}>
                <option>2D</option><option>Dolby Atmos</option><option>IMAX</option><option>4DX</option>
              </select>
              <input value={sDate} onChange={(e) => setSDate(e.target.value)} placeholder="Date" />
              <input value={sTime} onChange={(e) => setSTime(e.target.value)} placeholder="Time" />
              <input type="number" min={100} value={sPrice} onChange={(e) => setSPrice(Number(e.target.value))} />
              <button type="submit">+ Add Show</button>
            </form>
            <div className="pd-list">
              {shows.map((s) => (
                <div key={s.id} className="pd-item">
                  <div>
                    <b>{s.movieTitle} · {s.format}</b>
                    <span>{s.theatreName} · {s.showDate} · {s.showTime} · ₹{s.price}</span>
                  </div>
                  <button className="danger" onClick={() => removeShow(s.id)}>Delete</button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {notice && <div className="pd-toast">{notice}</div>}
    </div>
  )
}
