import { useEffect, useMemo, useState } from 'react'
import type { Movie } from './Home'
import SeatSelection, { type SeatSelectionProps } from './SeatSelection'
import Checkout, { type CheckoutProps } from './Checkout'
import './movieDetails.css'

type ShowStatus = 'AVAILABLE' | 'FILLING_FAST' | 'SOLD_OUT'
type Showtime = {
  id: string
  time: string
  format: '2D' | 'IMAX' | 'Dolby Atmos' | '4DX'
  price: number
  status: ShowStatus
}
type Theatre = {
  id: string
  name: string
  area: string
  amenities: string[]
  shows: Showtime[]
}
type Review = {
  id: string
  author: string
  rating: number
  text: string
  date: string
}

const CAST_MAP: Record<string, { director: string; music: string; cast: string[] }> = {
  'Jailer 2': {
    director: 'Nelson Dilipkumar',
    music: 'Anirudh Ravichander',
    cast: ['Rajinikanth', 'S. J. Suryah', 'Ramya Krishnan', 'Yogi Babu', 'Mirnaa', 'Mithun Chakraborty'],
  },
  'Jana Nayagan': {
    director: 'H. Vinoth',
    music: 'Anirudh Ravichander',
    cast: ['Vijay', 'Bobby Deol', 'Pooja Hegde', 'Mamitha Baiju', 'Prakash Raj', 'Gautham Menon'],
  },
  Karuppu: {
    director: 'RJ Balaji',
    music: 'Sai Abhyankkar',
    cast: ['Suriya', 'Trisha Krishnan', 'RJ Balaji', 'Indrans', 'Natty', 'Swasika'],
  },
  King: {
    director: 'Siddharth Anand',
    music: 'Anirudh Ravichander',
    cast: ['Shah Rukh Khan', 'Suhana Khan', 'Deepika Padukone', 'Abhishek Bachchan', 'Anil Kapoor'],
  },
  'Avengers: Doomsday': {
    director: 'Anthony & Joe Russo',
    music: 'Alan Silvestri',
    cast: ['Robert Downey Jr.', 'Pedro Pascal', 'Chris Evans', 'Chris Hemsworth', 'Vanessa Kirby', 'Florence Pugh'],
  },
}

const THEATRES_BY_CITY: Record<string, { name: string; area: string; amenities: string[] }[]> = {
  Chennai: [
    { name: 'Sathyam Cinemas (SPI)', area: 'Royapettah', amenities: ['Dolby Atmos', 'Food Court', 'M-Ticket'] },
    { name: 'PVR: Grand Mall', area: 'Velachery', amenities: ['IMAX', 'Recliners', 'Parking'] },
    { name: 'INOX: Marina Mall', area: 'OMR Navalur', amenities: ['4DX', 'Dolby Atmos', 'M-Ticket'] },
    { name: 'Luxe Cinemas', area: 'Phoenix Marketcity', amenities: ['IMAX', 'Gourmet F&B', 'Parking'] },
    { name: 'AGS Cinemas', area: 'T. Nagar', amenities: ['2D', 'Dolby 7.1', 'M-Ticket'] },
  ],
  Bengaluru: [
    { name: 'PVR: Orion Mall', area: 'Rajajinagar', amenities: ['IMAX', 'Gold Class', 'M-Ticket'] },
    { name: 'INOX: Garuda Mall', area: 'Magrath Road', amenities: ['Dolby Atmos', 'Food Court', 'Parking'] },
    { name: 'Cinepolis: Nexus', area: 'Koramangala', amenities: ['4DX', 'Recliners', 'M-Ticket'] },
  ],
  Hyderabad: [
    { name: 'AMB Cinemas', area: 'Gachibowli', amenities: ['Dolby Atmos', 'Laser 4K', 'M-Ticket'] },
    { name: 'Prasads Multiplex', area: 'Necklace Road', amenities: ['IMAX', 'Food Court', 'Parking'] },
    { name: 'PVR: Irrum Manzil', area: 'Panjagutta', amenities: ['4DX', 'Recliners', 'M-Ticket'] },
  ],
}

function getNextDates() {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const now = new Date()
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(now.getDate() + i)
    return {
      key: d.toISOString().slice(0, 10),
      label: i === 0 ? 'TODAY' : i === 1 ? 'TOMORROW' : days[d.getDay()].toUpperCase(),
      day: d.getDate(),
      month: months[d.getMonth()],
    }
  })
}

function buildTheatres(city: string, movieId: number, dayIdx: number): Theatre[] {
  const list = THEATRES_BY_CITY[city] || THEATRES_BY_CITY.Chennai
  const baseShows: { time: string; h: number; m: number; format: Showtime['format']; price: number }[] = [
    { time: '10:15 AM', h: 10, m: 15, format: '2D', price: 190 },
    { time: '01:30 PM', h: 13, m: 30, format: 'Dolby Atmos', price: 240 },
    { time: '04:45 PM', h: 16, m: 45, format: 'IMAX', price: 380 },
    { time: '07:15 PM', h: 19, m: 15, format: 'Dolby Atmos', price: 260 },
    { time: '10:30 PM', h: 22, m: 30, format: '4DX', price: 420 },
  ]
  const now = new Date()
  const nowMins = now.getHours() * 60 + now.getMinutes()
  return list
    .map((t, ti) => ({
      id: `${city}-${ti}`,
      ...t,
      shows: baseShows
        .filter((s) => dayIdx > 0 || s.h * 60 + s.m > nowMins)
        .map((s, si) => {
          const hash = (movieId + ti * 3 + si * 5 + dayIdx * 2) % 9
          const status: ShowStatus =
            hash === 0 ? 'SOLD_OUT' : hash <= 3 ? 'FILLING_FAST' : 'AVAILABLE'
          return {
            id: `${city}-${ti}-${si}-${dayIdx}`,
            time: s.time,
            format: s.format,
            price: s.price,
            status,
          }
        }),
    }))
    .filter((t) => t.shows.length > 0)
}

export default function MovieDetails({
  movie,
  city,
  user,
  onBack,
}: {
  movie: Movie
  city: string
  user: any
  onBack: () => void
}) {
  const dates = useMemo(() => getNextDates(), [])
  const [selectedDateIdx, setSelectedDateIdx] = useState(0)
  const [tab, setTab] = useState<'showtimes' | 'cast'>('showtimes')
  const [formatFilter, setFormatFilter] = useState<'All' | Showtime['format']>('All')
  const [trailerOpen, setTrailerOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [activeEventCheckout, setActiveEventCheckout] = useState<Omit<CheckoutProps, 'onBack' | 'onDone'> | null>(null)
  const [activeShow, setActiveShow] = useState<Omit<SeatSelectionProps, 'onBack' | 'user'> | null>(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('cineseat-active-show') || 'null')
      if (saved && saved.movieId === movie.id) return saved.data
      return null
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      if (activeShow) {
        sessionStorage.setItem('cineseat-active-show', JSON.stringify({ movieId: movie.id, data: activeShow }))
      } else {
        sessionStorage.removeItem('cineseat-active-show')
      }
    } catch {}
  }, [activeShow, movie.id])
  const [reviewText, setReviewText] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [ratingFilter, setRatingFilter] = useState<number | 'ALL'>('ALL')

  const isEvent = ['Sports Event', 'Musical Night', 'Comedy Event', 'Live Event'].includes(movie.genre)

  const defaultReviews = useMemo<Review[]>(() => {
    if (movie.genre === 'Sports Event') {
      return [
        { id: 's1', author: 'Vikram K.', rating: 5, text: 'Electric stadium atmosphere! Every boundary had the whole stand on its feet.', date: '2 days ago' },
        { id: 's2', author: 'Deepa R.', rating: 5, text: 'Pavilion view was crystal clear and gate entry with the QR pass was super smooth.', date: '3 days ago' },
        { id: 's3', author: 'Arjun M.', rating: 4, text: 'Great match experience overall. Reach 45 minutes early to avoid security queues.', date: '4 days ago' },
        { id: 's4', author: 'Suresh B.', rating: 4, text: 'Well-organized seating and good food stalls inside the stadium.', date: '5 days ago' },
        { id: 's5', author: 'Neha T.', rating: 3, text: 'Fun crowd energy, though parking exit after the match took a bit of time.', date: '1 week ago' },
      ]
    }
    if (movie.genre === 'Musical Night') {
      return [
        { id: 'm1', author: 'Aarav S.', rating: 5, text: 'Insane live sound and stage lighting! Easily the best concert night of the year.', date: '1 day ago' },
        { id: 'm2', author: 'Kavya N.', rating: 5, text: 'Fan Pit was totally worth it — non-stop energy from start to finish.', date: '2 days ago' },
        { id: 'm3', author: 'Rohan P.', rating: 4, text: 'Amazing setlist and visuals. Hydration counters were easy to find.', date: '3 days ago' },
        { id: 'm4', author: 'Meera V.', rating: 4, text: 'Entry via M-Ticket was fast. The finale track gave everyone goosebumps.', date: '5 days ago' },
        { id: 'm5', author: 'Siddharth J.', rating: 3, text: 'Loved the music, just wish the gates had opened 30 minutes earlier.', date: '1 week ago' },
      ]
    }
    if (movie.genre === 'Comedy Event' || movie.genre === 'Live Event') {
      return [
        { id: 'c1', author: 'Ananya G.', rating: 5, text: 'Laugh-out-loud from the very first minute! Brilliant crowd work.', date: '1 day ago' },
        { id: 'c2', author: 'Harish D.', rating: 5, text: 'Worth every rupee. Tight writing, zero dull moments, and crisp acoustics.', date: '2 days ago' },
        { id: 'c3', author: 'Divya L.', rating: 4, text: 'Auditorium seating was comfortable with clear sightlines even from the middle rows.', date: '4 days ago' },
        { id: 'c4', author: 'Kiran S.', rating: 4, text: 'Great weekend plan with friends — smooth QR check-in at the venue.', date: '5 days ago' },
        { id: 'c5', author: 'Pranav R.', rating: 3, text: 'Solid set with some hilarious bits, though the opening act ran a little long.', date: '1 week ago' },
      ]
    }
    return [
      { id: 'r1', author: 'Karthik R.', rating: 5, text: 'Massive theatrical experience! Sound design and visuals are next level on the big screen.', date: '2 days ago' },
      { id: 'r2', author: 'Priya S.', rating: 5, text: 'Unbelievable interval block and background score. Pure theatre magic!', date: '2 days ago' },
      { id: 'r3', author: 'Vignesh A.', rating: 4, text: 'Gripping pacing from start to finish. Definitely worth watching in Dolby Atmos or IMAX.', date: '3 days ago' },
      { id: 'r4', author: 'Sneha M.', rating: 4, text: 'Strong performances and stunning cinematography. One of the best releases of 2026.', date: '5 days ago' },
      { id: 'r5', author: 'Rahul N.', rating: 3, text: 'Good entertainer overall — second half shines brighter than the first.', date: '1 week ago' },
    ]
  }, [movie.genre])

  const storageKey = `cineseat-reviews-${movie.id}`
  const [reviews, setReviews] = useState<Review[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null')
      if (Array.isArray(saved) && saved.length) return saved
    } catch {}
    return defaultReviews
  })

  const filteredReviews = useMemo(
    () => (ratingFilter === 'ALL' ? reviews : reviews.filter((r) => r.rating === ratingFilter)),
    [reviews, ratingFilter]
  )

  const meta = CAST_MAP[movie.title] || {
    director: 'Acclaimed Director',
    music: 'Original Score',
    cast: ['Lead Actor', 'Co-Star', 'Supporting Cast', 'Ensemble'],
  }

  const fallbackTheatres = useMemo(
    () => buildTheatres(city, movie.id, selectedDateIdx),
    [city, movie.id, selectedDateIdx]
  )
  const [theatres, setTheatres] = useState<Theatre[]>(fallbackTheatres)

  useEffect(() => {
    setTheatres(fallbackTheatres)
    const dKey = dates[selectedDateIdx]?.key || ''
    fetch(`/api/catalog/movies/${movie.id}/showtimes?city=${encodeURIComponent(city)}&date=${encodeURIComponent(dKey)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        const list: Theatre[] = Array.isArray(d) && d.length ? d : fallbackTheatres
        setTheatres(list)
        const ids = list.flatMap((t) => t.shows.map((s) => `${movie.id}-${s.id}`)).join(',')
        if (!ids) return
        try {
          const occRes = await fetch(`/api/booking/shows/occupancy?showIds=${encodeURIComponent(ids)}`)
          if (!occRes.ok) return
          const occ: Record<string, { occupied: number; capacity: number; status: ShowStatus }> = await occRes.json()
          setTheatres(
            list.map((t) => ({
              ...t,
              shows: t.shows.map((s) => {
                const real = occ[`${movie.id}-${s.id}`]
                return real ? { ...s, status: real.status } : s
              }),
            }))
          )
        } catch {}
      })
      .catch(() => {})
  }, [movie.id, city, selectedDateIdx, dates, fallbackTheatres])

  useEffect(() => {
    fetch(`/api/catalog/movies/${movie.id}/reviews`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d) && d.length) {
          setReviews(
            d.map((x: any) => ({
              id: String(x.id),
              author: x.author,
              rating: x.rating,
              text: x.text,
              date: x.createdAt ? new Date(x.createdAt).toLocaleDateString() : 'Recent',
            }))
          )
        }
      })
      .catch(() => {})
  }, [movie.id])

  const isPastShowTime = (timeStr: string) => {
    if (selectedDateIdx > 0) return false
    const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
    if (!m) return false
    let h = parseInt(m[1], 10)
    const min = parseInt(m[2], 10)
    const ap = m[3].toUpperCase()
    if (ap === 'PM' && h < 12) h += 12
    if (ap === 'AM' && h === 12) h = 0
    const now = new Date()
    return h * 60 + min <= now.getHours() * 60 + now.getMinutes()
  }

  const filteredTheatres = useMemo(
    () =>
      theatres
        .map((t) => ({
          ...t,
          shows: t.shows.filter(
            (s) => (formatFilter === 'All' || s.format === formatFilter) && !isPastShowTime(s.time)
          ),
        }))
        .filter((t) => t.shows.length > 0),
    [theatres, formatFilter, selectedDateIdx]
  )

  const showToast = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 4000)
  }

  const submitReview = async (e: any) => {
    e.preventDefault()
    if (!reviewText.trim()) return
    const author = user?.name || 'Guest Viewer'
    const text = reviewText.trim()
    let saved: Review = {
      id: String(Date.now()),
      author,
      rating: reviewRating,
      text,
      date: 'Just now',
    }
    try {
      const r = await fetch(`/api/catalog/movies/${movie.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, rating: reviewRating, text }),
      })
      if (r.ok) {
        const d = await r.json()
        saved = {
          id: String(d.id),
          author: d.author,
          rating: d.rating,
          text: d.text,
          date: 'Just now',
        }
      }
    } catch {}
    const updated = [saved, ...reviews]
    setReviews(updated)
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated))
    } catch {}
    setReviewText('')
    showToast('Thanks for sharing your review!')
  }

  const fallbackEventVenues = useMemo(() => {
    const startTime =
      movie.genre === 'Sports Event'
        ? 'Gates open 05:30 PM · Match starts 07:30 PM'
        : movie.genre === 'Musical Night'
          ? 'Gates open 05:00 PM · Show starts 06:30 PM'
          : 'Doors open 06:30 PM · Show starts 07:30 PM'

    const tiers =
      movie.genre === 'Sports Event'
        ? [
            { id: 'gen', time: 'General Stand', format: '2D' as const, price: 499, status: 'AVAILABLE' as ShowStatus },
            { id: 'pav', time: 'Pavilion Terrace', format: '2D' as const, price: 1499, status: 'FILLING_FAST' as ShowStatus },
            { id: 'vip', time: 'VIP Hospitality', format: '2D' as const, price: 3999, status: 'FILLING_FAST' as ShowStatus },
          ]
        : movie.genre === 'Musical Night'
          ? [
              { id: 'ga', time: 'General Entry', format: '2D' as const, price: 1499, status: 'AVAILABLE' as ShowStatus },
              { id: 'fan', time: 'Fan Pit', format: '2D' as const, price: 2999, status: 'FILLING_FAST' as ShowStatus },
              { id: 'vip', time: 'VIP Lounge', format: '2D' as const, price: 5499, status: 'AVAILABLE' as ShowStatus },
            ]
          : [
              { id: 'sil', time: 'Silver Seating', format: '2D' as const, price: 499, status: 'AVAILABLE' as ShowStatus },
              { id: 'gld', time: 'Gold Seating', format: '2D' as const, price: 999, status: 'FILLING_FAST' as ShowStatus },
              { id: 'vip', time: 'Front Row VIP', format: '2D' as const, price: 1799, status: 'AVAILABLE' as ShowStatus },
            ]

    const venueName =
      movie.genre === 'Sports Event'
        ? `${city} Stadium / Official Match Venue`
        : movie.genre === 'Musical Night'
          ? `${city} Arena / Open-Air Grounds`
          : `${city} Auditorium / Comedy Club`

    return [
      {
        id: `ev-${movie.id}`,
        name: venueName,
        area: `${movie.releaseDate} · ${startTime}`,
        amenities: ['M-Ticket Entry', 'Security Check', 'Food & Beverages'],
        shows: tiers,
      },
    ]
  }, [movie.genre, movie.id, movie.releaseDate, city])

  const selectedDate = dates[selectedDateIdx]
  const [eventVenues, setEventVenues] = useState<Theatre[]>(fallbackEventVenues)

  useEffect(() => {
    if (!isEvent) return
    setEventVenues(fallbackEventVenues)
    fetch(
      `/api/catalog/events/${movie.id}/passes?city=${encodeURIComponent(city)}&genre=${encodeURIComponent(movie.genre)}&date=${encodeURIComponent(movie.releaseDate)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d) && d.length) setEventVenues(d)
      })
      .catch(() => {})
  }, [isEvent, movie.id, movie.genre, movie.releaseDate, city, fallbackEventVenues])

  if (activeEventCheckout) {
    return (
      <Checkout
        {...activeEventCheckout}
        onBack={() => setActiveEventCheckout(null)}
        onDone={() => {
          setActiveEventCheckout(null)
          onBack()
        }}
      />
    )
  }

  if (activeShow) {
    return (
      <SeatSelection
        {...activeShow}
        user={user}
        onBack={() => setActiveShow(null)}
      />
    )
  }

  return (
    <div className="md-shell">
      {/* Top sticky bar */}
      <header className="md-nav">
        <button className="md-backBtn" onClick={onBack}>
          ← Back to Home
        </button>
        <div className="md-navCity">📍 {city}</div>
      </header>

      {/* Hero banner */}
      <section className="md-hero">
        <div
          className="md-heroBg"
          style={{ backgroundImage: `url(${movie.banner || movie.poster})` }}
        />
        <div className="md-heroScrim" />

        <div className="md-heroInner">
          <div className="md-poster">
            <img src={movie.poster} alt={movie.title} />
          </div>

          <div className="md-info">
            <div className="md-badges">
              <span className="md-cert">{movie.certificate}</span>
              <span className="md-pill">{movie.language}</span>
              <span className="md-pill">{movie.genre}</span>
            </div>

            <h1>{movie.title}</h1>

            <div className="md-metaRow">
              <span className="md-rating">★ {movie.rating.toFixed(1)} / 10</span>
              <span>•</span>
              <span>{movie.duration}</span>
              <span>•</span>
              <span>{movie.releaseDate}</span>
            </div>

            <p className="md-story">{movie.story}</p>

            {!isEvent && (
              <div className="md-crew">
                <span>
                  <b>Director:</b> {meta.director}
                </span>
                <span>
                  <b>Music:</b> {meta.music}
                </span>
              </div>
            )}

            <div className="md-heroBtns">
              <button className="md-btnPrimary" onClick={() => setTab('showtimes')}>
                {isEvent ? 'Book Passes →' : 'Book Showtimes →'}
              </button>
              <button className="md-btnGhost" onClick={() => setTrailerOpen(true)}>
                {isEvent ? '▶ Event Preview' : '▶ Watch Trailer'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main content */}
      <main className="md-main">
        <div className="md-tabs">
          <button
            className={tab === 'showtimes' ? 'active' : ''}
            onClick={() => setTab('showtimes')}
          >
            {isEvent ? 'Venue & Passes' : 'Showtimes & Theatres'}
          </button>
          <button
            className={tab === 'cast' ? 'active' : ''}
            onClick={() => setTab('cast')}
          >
            {isEvent ? `Event Info & Reviews (${reviews.length})` : `Cast & Reviews (${reviews.length})`}
          </button>
        </div>

        {tab === 'showtimes' ? (
          isEvent ? (
            <section className="md-showSection">
              <div className="md-legend" style={{ marginBottom: 14 }}>
                <span className="dot avail">Available</span>
                <span className="dot fast">Filling Fast</span>
                <span className="dot sold">Sold Out</span>
              </div>

              <div className="md-theatreList">
                {eventVenues.map((v) => (
                  <article key={v.id} className="md-theatre">
                    <div className="md-theatreHead">
                      <div>
                        <h3>📍 {v.name}</h3>
                        <p>{v.area}</p>
                      </div>
                      <div className="md-amenities">
                        {v.amenities.map((a) => (
                          <span key={a}>{a}</span>
                        ))}
                      </div>
                    </div>

                    <div className="md-shows">
                      {v.shows.map((s) => (
                        <button
                          key={s.id}
                          disabled={s.status === 'SOLD_OUT'}
                          className={'md-showChip ' + s.status.toLowerCase()}
                          onClick={() => {
                            const holder = user?.email || localStorage.getItem('cineseat-guest-id') || 'guest-' + Math.random().toString(36).slice(2, 10)
                            if (!user?.email) localStorage.setItem('cineseat-guest-id', holder)
                            setActiveEventCheckout({
                              showId: `ev-${movie.id}-${s.id}`,
                              movieTitle: movie.title,
                              moviePoster: movie.poster,
                              theatreName: v.name,
                              showTime: s.time,
                              format: 'Event Pass',
                              dateLabel: movie.releaseDate,
                              seats: [`${s.time} Pass`],
                              seatTotal: s.price,
                              holder,
                              initialTimer: 300,
                            })
                          }}
                        >
                          <b>{s.time}</b>
                          <small>₹{s.price} per pass</small>
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <section className="md-showSection">
            {/* 7-day date strip */}
            <div className="md-dateRow">
              {dates.map((d, i) => (
                <button
                  key={d.key}
                  className={'md-dateChip' + (i === selectedDateIdx ? ' active' : '')}
                  onClick={() => setSelectedDateIdx(i)}
                >
                  <span className="md-dateLabel">{d.label}</span>
                  <b>{d.day}</b>
                  <span className="md-dateMonth">{d.month}</span>
                </button>
              ))}
            </div>

            {/* Format filter + legend */}
            <div className="md-filterRow">
              <div className="md-formats">
                {(['All', '2D', 'Dolby Atmos', 'IMAX', '4DX'] as const).map((f) => (
                  <button
                    key={f}
                    className={formatFilter === f ? 'on' : ''}
                    onClick={() => setFormatFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="md-legend">
                <span className="dot avail">Available</span>
                <span className="dot fast">Filling Fast</span>
                <span className="dot sold">Sold Out</span>
              </div>
            </div>

            {/* Theatres list */}
            <div className="md-theatreList">
              {filteredTheatres.map((t) => (
                <article key={t.id} className="md-theatre">
                  <div className="md-theatreHead">
                    <div>
                      <h3>{t.name}</h3>
                      <p>{t.area}, {city}</p>
                    </div>
                    <div className="md-amenities">
                      {t.amenities.map((a) => (
                        <span key={a}>{a}</span>
                      ))}
                    </div>
                  </div>

                  <div className="md-shows">
                    {t.shows.map((s) => (
                      <button
                        key={s.id}
                        disabled={s.status === 'SOLD_OUT'}
                        className={'md-showChip ' + s.status.toLowerCase()}
                        onClick={() =>
                          setActiveShow({
                            showId: `${movie.id}-${s.id}`,
                            movieTitle: movie.title,
                            moviePoster: movie.poster,
                            theatreName: t.name,
                            showTime: s.time,
                            format: s.format,
                            dateLabel: `${selectedDate.day} ${selectedDate.month}`,
                            basePrice: s.price,
                          })
                        }
                      >
                        <b>{s.time}</b>
                        <small>
                          {s.format} · ₹{s.price}
                        </small>
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            </section>
          )
        ) : (
          <section className="md-castSection">
            {isEvent ? (
              <div style={{ marginBottom: 32 }}>
                <h2>About This Event</h2>
                <div className="md-theatre">
                  <p style={{ margin: '0 0 10px', fontSize: 14.5, lineHeight: 1.65, color: '#d4d4e2' }}>
                    {movie.story}
                  </p>
                  <div className="md-amenities">
                    <span>Category: {movie.language}</span>
                    <span>Schedule: {movie.releaseDate}</span>
                    <span>Duration: {movie.duration}</span>
                    <span>Entry: {movie.certificate}</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <h2>Cast</h2>
                <div className="md-castGrid">
                  {meta.cast.map((person) => (
                    <div key={person} className="md-castCard">
                      <div className="md-avatar">
                        {person
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <b>{person}</b>
                      <span>Cast</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="md-reviewsBlock">
              <h2>Audience Reviews</h2>
              <form className="md-reviewForm" onSubmit={submitReview}>
                <div className="md-starsPick">
                  <span>Your rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={n <= reviewRating ? 'on' : ''}
                      onClick={() => setReviewRating(n)}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder={`Share what you thought about ${movie.title}…`}
                  rows={2}
                />
                <button className="md-btnPrimary small" type="submit">
                  Post Review
                </button>
              </form>

              <div className="md-formats" style={{ marginBottom: 14 }}>
                {(['ALL', 5, 4, 3, 2, 1] as const).map((rf) => {
                  const count = rf === 'ALL' ? reviews.length : reviews.filter((r) => r.rating === rf).length
                  return (
                    <button
                      key={String(rf)}
                      className={ratingFilter === rf ? 'on' : ''}
                      onClick={() => setRatingFilter(rf)}
                    >
                      {rf === 'ALL' ? `All (${count})` : `${rf}★ (${count})`}
                    </button>
                  )
                })}
              </div>

              <div className="md-reviewList">
                {filteredReviews.length ? (
                  filteredReviews.map((r) => (
                    <article key={r.id} className="md-reviewCard">
                      <div className="md-reviewHead">
                        <b>{r.author}</b>
                        <span className="md-rating">★ {r.rating}/5</span>
                      </div>
                      <p>{r.text}</p>
                      <small>{r.date}</small>
                    </article>
                  ))
                ) : (
                  <p style={{ color: '#9e9eb4', fontSize: 13.5 }}>No reviews with this star rating yet.</p>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Trailer modal */}
      {trailerOpen && (
        <div className="md-modalBackdrop" onClick={() => setTrailerOpen(false)}>
          <div className="md-modal" onClick={(e) => e.stopPropagation()}>
            <div className="md-modalHead">
              <h3>{movie.title} — Official Trailer</h3>
              <button onClick={() => setTrailerOpen(false)}>✕</button>
            </div>
            <div className="md-trailerStage">
              <img src={movie.banner || movie.poster} alt={movie.title} />
              <div className="md-trailerOverlay">
                <div className="md-playRing">▶</div>
                <p>Trailer stream will connect in Phase 9 (Media CDN).</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {notice && <div className="md-toast">{notice}</div>}
    </div>
  )
}
