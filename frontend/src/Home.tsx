import { useEffect, useMemo, useState } from 'react'
import MovieDetails from './MovieDetails'
import MyBookings from './MyBookings'
import './home.css'

export type Movie = {
  id: number
  title: string
  language: string
  genre: string
  rating: number
  duration: string
  releaseDate: string
  poster: string
  banner?: string
  status: string
  city: string
  story: string
  certificate: string
}

type EventItem = {
  id: number
  title: string
  category: string
  venue: string
  date: string
  price: number
  poster: string
  city: string
}

type Offer = {
  id: number
  title: string
  code: string
  description: string
}

type HomeData = {
  cities: string[]
  movies: Movie[]
  events: EventItem[]
  offers: Offer[]
}

const seed: HomeData = {
  cities: ['Chennai', 'Bengaluru', 'Hyderabad', 'Coimbatore', 'Mumbai', 'Pune'],
  movies: [
    // Tamil 2026 Trending
    { id: 1, title: 'Jailer 2', language: 'Tamil', genre: 'Action Comedy', rating: 9.2, duration: '2h 52m', releaseDate: '15 Oct 2026', poster: '/images/tamil-jailer-2.jpg', banner: '/images/tamil-jailer-2.jpg', status: 'NOW_SHOWING', city: 'Chennai', story: 'Set three months after Jailer, “Tiger” Muthuvel Pandian returns to dismantle the broader hierarchy of the idol-smuggling syndicate.', certificate: 'UA' },
    { id: 2, title: 'Jana Nayagan', language: 'Tamil', genre: 'Political Action Drama', rating: 9.0, duration: '2h 50m', releaseDate: '23 Jul 2026', poster: '/images/tamil-jana-nayagan.jpg', banner: '/images/tamil-jana-nayagan.jpg', status: 'TRENDING', city: 'Chennai', story: 'In Vijay’s 69th and final film, a former Tamil Nadu Police Inspector mentors a deceased friend’s daughter while confronting corrupt forces.', certificate: 'UA' },
    { id: 3, title: 'Karuppu', language: 'Tamil', genre: 'Fantasy Action Drama', rating: 8.8, duration: '2h 38m', releaseDate: '2026', poster: '/images/tamil-karuppu.webp', banner: '/images/tamil-karuppu.webp', status: 'NOW_SHOWING', city: 'Chennai', story: 'A Tamil fantasy action drama directed by RJ Balaji, starring Suriya and Trisha Krishnan with music by Sai Abhyankkar.', certificate: 'UA' },
    { id: 4, title: 'Scene', language: 'Tamil', genre: 'Drama Thriller', rating: 8.6, duration: '2h 26m', releaseDate: '2026', poster: '/images/tamil-scene.jpg', banner: '/images/tamil-scene.jpg', status: 'NOW_SHOWING', city: 'Chennai', story: 'One of 2026’s top-grossing Tamil films, backed by Zhagaram Studios and 2D Entertainment.', certificate: 'UA' },
    { id: 5, title: 'O.M: Operation Mole', language: 'Tamil', genre: 'Spy Action Thriller', rating: 8.7, duration: '2h 34m', releaseDate: '2026', poster: '/images/tamil-om-operation-mole.webp', banner: '/images/tamil-om-operation-mole.webp', status: 'COMING_SOON', city: 'Chennai', story: 'An undercover operation uncovers a deep mole inside the intelligence network in this high-stakes Tamil thriller.', certificate: 'UA' },

    // Bollywood 2026 Trending
    { id: 6, title: 'King', language: 'Hindi', genre: 'Action Thriller', rating: 8.9, duration: '2h 48m', releaseDate: '24 Dec 2026', poster: '/images/bollywood-king.jpg', banner: '/images/bollywood-king.jpg', status: 'NOW_SHOWING', city: 'Chennai', story: 'A ruthless assassin trains a young woman seeking revenge for her parents’ deaths, pulling them deep into the criminal underworld.', certificate: 'UA' },
    { id: 7, title: 'Ramayana Part 1', language: 'Hindi', genre: 'Epic Fantasy Drama', rating: 9.3, duration: '3h 05m', releaseDate: '2026', poster: '/images/bollywood-ramayana-part-1.jpg', banner: '/images/bollywood-ramayana-part-1.jpg', status: 'TRENDING', city: 'Chennai', story: 'The monumental cinematic adaptation of the timeless Indian epic, among the biggest Bollywood releases of 2026.', certificate: 'U' },
    { id: 8, title: 'Dhurandhar 2', language: 'Hindi', genre: 'Action Thriller', rating: 8.9, duration: '2h 44m', releaseDate: '2026', poster: '/images/bollywood-dhurandhar-2.jpg', banner: '/images/bollywood-dhurandhar-2.jpg', status: 'TRENDING', city: 'Chennai', story: 'The high-octane sequel continuing the explosive underworld saga and one of 2026’s top Hindi blockbusters.', certificate: 'A' },
    { id: 9, title: 'Border 2', language: 'Hindi', genre: 'War Action Drama', rating: 8.8, duration: '2h 56m', releaseDate: '2026', poster: '/images/bollywood-border-2.webp', banner: '/images/bollywood-border-2.webp', status: 'NOW_SHOWING', city: 'Chennai', story: 'A stirring tale of courage, sacrifice, and brotherhood along the front lines of Indian defence.', certificate: 'UA' },
    { id: 10, title: 'Alpha', language: 'Hindi', genre: 'Spy Action', rating: 8.5, duration: '2h 28m', releaseDate: '2026', poster: '/images/bollywood-alpha.jpg', banner: '/images/bollywood-alpha.jpg', status: 'COMING_SOON', city: 'Chennai', story: 'A relentless female-led spy thriller set across global flashpoints in the expanding YRF Spy Universe.', certificate: 'UA' },

    // Hollywood 2026 Trending
    { id: 11, title: 'Avengers: Doomsday', language: 'English', genre: 'Superhero Sci-Fi', rating: 9.2, duration: '2h 58m', releaseDate: '18 Dec 2026', poster: '/images/hollywood-avengers-doomsday.jpg', banner: '/images/hollywood-avengers-doomsday.jpg', status: 'TRENDING', city: 'Chennai', story: 'As the multiverse collapses, the Avengers, Fantastic Four, and X-Men unite from across realities against Doctor Doom.', certificate: 'UA' },
    { id: 12, title: 'Dune: Part Three', language: 'English', genre: 'Sci-Fi Epic', rating: 9.1, duration: '2h 54m', releaseDate: '2026', poster: '/images/hollywood-dune-part-three.jpg', banner: '/images/hollywood-dune-part-three.jpg', status: 'COMING_SOON', city: 'Chennai', story: 'The epic chapter continuing Paul Atreides’ reign on Arrakis and the sweeping destiny of the known universe.', certificate: 'UA' },
    { id: 13, title: 'The Odyssey', language: 'English', genre: 'Epic Adventure', rating: 9.0, duration: '2h 49m', releaseDate: '2026', poster: '/images/hollywood-the-odyssey.jpg', banner: '/images/hollywood-the-odyssey.jpg', status: 'COMING_SOON', city: 'Chennai', story: 'Universal Pictures’ monumental mythic adventure across treacherous seas and legendary realms.', certificate: 'UA' },
    { id: 14, title: 'Spider-Man: Brand New Day', language: 'English', genre: 'Superhero Action', rating: 9.1, duration: '2h 32m', releaseDate: '2026', poster: '/images/hollywood-spider-man-brand-new-day.webp', banner: '/images/hollywood-spider-man-brand-new-day.webp', status: 'TRENDING', city: 'Chennai', story: 'Sony Pictures’ global blockbuster following Peter Parker into a bold new chapter of his hero journey.', certificate: 'UA' },
    { id: 15, title: 'Toy Story 5', language: 'English', genre: 'Animation Family', rating: 8.7, duration: '1h 48m', releaseDate: '2026', poster: '/images/hollywood-toy-story-5.jpg', banner: '/images/hollywood-toy-story-5.jpg', status: 'COMING_SOON', city: 'Chennai', story: 'Woody, Buzz, and the gang face their biggest challenge yet in a new era of digital play.', certificate: 'U' },
  ],
  events: [
    { id: 1, title: 'Neon Nights Live Concert', category: 'Concert', venue: 'Phoenix Arena, Chennai', date: '31 Dec 2026', price: 999, poster: '/images/poster-concert.webp', city: 'Chennai' },
    { id: 2, title: 'Stand-up Under the Stars', category: 'Comedy', venue: 'Music Academy, Chennai', date: '04 Jan 2027', price: 499, poster: '/images/poster-noir.webp', city: 'Chennai' },
    { id: 3, title: 'Chennai Food & Film Fest', category: 'Festival', venue: 'Island Grounds, Chennai', date: '11 Jan 2027', price: 299, poster: '/images/poster-monsoon.webp', city: 'Chennai' },
  ],
  offers: [
    { id: 1, title: 'Flat ₹150 off', code: 'CINE150', description: 'On your first two movie tickets' },
    { id: 2, title: 'Buy 1 Get 1', code: 'POPCORN', description: 'On select popcorn combos at checkout' },
    { id: 3, title: '20% cashback', code: 'WEEKEND20', description: 'Weekend shows paid with CineSeat Wallet' },
  ],
}

export default function Home({
  user,
  onSignOut,
  onSignIn,
}: {
  user: any
  onSignOut: () => void
  onSignIn: () => void
}) {
  const [data, setData] = useState<HomeData>(seed)
  const [city, setCity] = useState('Chennai')
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState('All')
  const [genre, setGenre] = useState('All')
  const [banner, setBanner] = useState(0)
  const [paused, setPaused] = useState(false)
  const [notice, setNotice] = useState('')
  const [showBookings, setShowBookings] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('cineseat-show-bookings') === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      if (showBookings) sessionStorage.setItem('cineseat-show-bookings', '1')
      else sessionStorage.removeItem('cineseat-show-bookings')
    } catch {}
  }, [showBookings])

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('cineseat-selected-movie') || 'null')
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      if (selectedMovie) sessionStorage.setItem('cineseat-selected-movie', JSON.stringify(selectedMovie))
      else sessionStorage.removeItem('cineseat-selected-movie')
    } catch {}
  }, [selectedMovie])

  useEffect(() => {
    fetch('/api/catalog/home?city=' + encodeURIComponent(city))
      .then((r) => {
        if (!r.ok) throw 0
        return r.json()
      })
      .then((d) => {
        setData({ ...d, movies: seed.movies })
      })
      .catch(() => {})
  }, [city])

  const banners = useMemo(
    () => data.movies.filter((m) => m.status !== 'COMING_SOON').slice(0, 5),
    [data.movies]
  )
  const hero = banners[banner % banners.length]

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setBanner((b) => (b + 1) % banners.length), 5000)
    return () => clearInterval(t)
  }, [paused, banners.length])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const filtered = useMemo(
    () =>
      data.movies.filter(
        (m) =>
          (language === 'All' || m.language === language) &&
          (genre === 'All' || m.genre.toLowerCase().includes(genre.toLowerCase())) &&
          (m.title + ' ' + m.language + ' ' + m.genre).toLowerCase().includes(query.toLowerCase())
      ),
    [data.movies, language, genre, query]
  )

  const now = filtered.filter((m) => m.status === 'NOW_SHOWING')
  const trending = filtered.filter((m) => m.status === 'TRENDING' || m.rating >= 8.9).slice(0, 6)
  const soon = filtered.filter((m) => m.status === 'COMING_SOON')

  const languages = ['All', ...Array.from(new Set(data.movies.map((m) => m.language)))]
  const genres = ['All', 'Action', 'Drama', 'Sci-Fi', 'Thriller', 'Superhero', 'Fantasy']

  const book = (m: Movie) => setSelectedMovie(m)

  if (showBookings) {
    return (
      <MyBookings
        user={user}
        onBack={() => setShowBookings(false)}
      />
    )
  }

  if (selectedMovie) {
    return (
      <MovieDetails
        movie={selectedMovie}
        city={city}
        user={user}
        onBack={() => setSelectedMovie(null)}
      />
    )
  }

  return (
    <div className="xh-shell">
      {/* Sticky glassmorphic navbar */}
      <header className="xh-nav">
        <a className="xh-brand" href="#top">
          <span className="xh-mark">▶</span>
          <span>
            Cine<em>Seat</em>
          </span>
        </a>

        <nav className="xh-links">
          <a className="active" href="#top">Home</a>
          <a href="#movies">Now Showing</a>
          <a href="#trending">Trending</a>
          <a href="#events">Events</a>
          <a href="#offers">Offers</a>
          <a onClick={() => setShowBookings(true)}>My Tickets</a>
        </nav>

        <div className="xh-actions">
          <label className="xh-cityPill">
            <span>📍</span>
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {data.cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button
            className="xh-help"
            onClick={() => setNotice('Help centre: bookings, refunds and theatre support.')}
          >
            ? Help
          </button>
          {user ? (
            <button className="xh-cta" onClick={onSignOut}>
              Sign out · {String(user.name).toUpperCase()}
            </button>
          ) : (
            <button className="xh-cta" onClick={onSignIn}>
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Full-bleed spotlight hero with blurred ambient mood + uncropped poster */}
      <section
        id="top"
        className="xh-hero"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="xh-heroBg" aria-hidden="true">
          {banners.map((b, i) => (
            <div
              key={b.id}
              className={'xh-heroBgImg' + (i === banner % banners.length ? ' is-on' : '')}
              style={{ backgroundImage: `url(${b.banner || b.poster})` }}
            />
          ))}
          <div className="xh-heroScrim" />
        </div>

        <div className="xh-heroInner">
          <div className="xh-heroCopy" key={hero.id}>
            <div className="xh-heroBadges">
              <span className="xh-live">
                <i /> SPOTLIGHT · {city.toUpperCase()}
              </span>
              <span className="xh-cert">{hero.certificate}</span>
            </div>

            <h1>{hero.title}</h1>

            <div className="xh-heroMeta">
              <span className="xh-star">★ {hero.rating.toFixed(1)}</span>
              <span>•</span>
              <span>{hero.language}</span>
              <span>•</span>
              <span>{hero.genre}</span>
              <span>•</span>
              <span>{hero.duration}</span>
              <span>•</span>
              <span>{hero.releaseDate}</span>
            </div>

            <p className="xh-heroStory">{hero.story}</p>

            <div className="xh-heroBtns">
              <button className="xh-btnPrimary" onClick={() => book(hero)}>
                Book Tickets <span>→</span>
              </button>
              <button
                className="xh-btnGhost"
                onClick={() => setNotice(`Trailer for ${hero.title} opens in the next phase.`)}
              >
                ▶ Watch Trailer
              </button>
            </div>

            <div className="xh-dots">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  aria-label={b.title}
                  className={i === banner % banners.length ? 'on' : ''}
                  onClick={() => setBanner(i)}
                >
                  {i === banner % banners.length && !paused && <span key={banner} className="xh-bar" />}
                </button>
              ))}
            </div>
          </div>

          <div className="xh-heroPoster" key={'p-' + hero.id}>
            <img src={hero.poster} alt={hero.title} />
          </div>
        </div>
      </section>

      {/* Main content container */}
      <main className="xh-main">
        {/* Greeting + floating glass search & filters */}
        <section className="xh-command">
          <div className="xh-greet">
            <span className="xh-greetSub">
              {user ? `Welcome back, ${String(user.name).toUpperCase()}` : 'Discover Cinema'}
            </span>
            <div className="xh-searchWrap">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="9" r="6" />
                <path d="M13.5 13.5L17.5 17.5" strokeLinecap="round" />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search movies, languages or genres in ${city}…`}
              />
              {query && (
                <button className="xh-clear" onClick={() => setQuery('')}>
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="xh-filterBar">
            <div className="xh-chipGroup">
              <span className="xh-chipLabel">Language</span>
              {languages.map((l) => (
                <button
                  key={l}
                  className={language === l ? 'on' : ''}
                  onClick={() => setLanguage(l)}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="xh-chipGroup">
              <span className="xh-chipLabel">Genre</span>
              {genres.map((g) => (
                <button
                  key={g}
                  className={genre === g ? 'on' : ''}
                  onClick={() => setGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Now Showing */}
        <section id="movies" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Now Showing</h2>
              <p>In theatres near you · {city}</p>
            </div>
            <span className="xh-count">{now.length} films</span>
          </div>

          {now.length ? (
            <div className="xh-grid">
              {now.map((m, idx) => (
                <article
                  key={m.id}
                  className="xh-card"
                  style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                  onClick={() => book(m)}
                >
                  <div className="xh-poster">
                    <img src={m.poster} alt={m.title} loading="lazy" />
                    <span className="xh-ratingBadge">★ {m.rating.toFixed(1)}</span>
                    <div className="xh-hoverAction">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          book(m)
                        }}
                      >
                        Book Tickets
                      </button>
                    </div>
                  </div>
                  <div className="xh-meta">
                    <h3>{m.title}</h3>
                    <p>
                      {m.language} · {m.genre}
                    </p>
                    <small>
                      {m.duration} · {m.certificate}
                    </small>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="xh-empty">No movies match your search and filters.</p>
          )}
        </section>

        {/* Trending Now — Netflix Top-10 style numbered strip */}
        {trending.length > 0 && (
          <section id="trending" className="xh-section">
            <div className="xh-secHead">
              <div>
                <h2>Trending Now</h2>
                <p>Most booked across {city} this week</p>
              </div>
            </div>

            <div className="xh-rankStrip">
              {trending.map((m, i) => (
                <article key={m.id} className="xh-rankCard" onClick={() => book(m)}>
                  <span className="xh-rankNum">{i + 1}</span>
                  <div className="xh-rankPoster">
                    <img src={m.poster} alt={m.title} loading="lazy" />
                    <span className="xh-ratingBadge">★ {m.rating.toFixed(1)}</span>
                  </div>
                  <div className="xh-rankInfo">
                    <h3>{m.title}</h3>
                    <p>{m.language} · {m.duration}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Coming Soon */}
        {soon.length > 0 && (
          <section className="xh-section">
            <div className="xh-secHead">
              <div>
                <h2>Coming Soon</h2>
                <p>Upcoming blockbusters to mark on your calendar</p>
              </div>
            </div>

            <div className="xh-grid">
              {soon.map((m) => (
                <article
                  key={m.id}
                  className="xh-card"
                  onClick={() => setNotice(`We will notify you when bookings open for ${m.title}.`)}
                >
                  <div className="xh-poster">
                    <img src={m.poster} alt={m.title} loading="lazy" />
                    <span className="xh-dateTag">{m.releaseDate}</span>
                    <div className="xh-hoverAction">
                      <button
                        className="notify"
                        onClick={(e) => {
                          e.stopPropagation()
                          setNotice(`We will notify you when bookings open for ${m.title}.`)
                        }}
                      >
                        Notify Me
                      </button>
                    </div>
                  </div>
                  <div className="xh-meta">
                    <h3>{m.title}</h3>
                    <p>{m.language} · {m.genre}</p>
                    <small>{m.duration} · {m.certificate}</small>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Events */}
        <section id="events" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Live Events</h2>
              <p>Concerts, stand-up comedy and festivals in {city}</p>
            </div>
          </div>

          <div className="xh-eventGrid">
            {data.events.map((e) => {
              const asItem: Movie = {
                id: 200 + e.id,
                title: e.title,
                language: e.category,
                genre: 'Live Event',
                rating: 9.0,
                duration: '2h 30m',
                releaseDate: e.date,
                poster: e.poster,
                banner: e.poster,
                status: 'NOW_SHOWING',
                city: e.city || city,
                story: `${e.title} live at ${e.venue}. Tickets start at ₹${e.price} onwards.`,
                certificate: 'U',
              }
              return (
                <article
                  key={e.id}
                  className="xh-event"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMovie(asItem)}
                >
                  <img src={e.poster} alt={e.title} loading="lazy" />
                  <div className="xh-eventBody">
                    <span className="xh-eventCat">{e.category}</span>
                    <h3>{e.title}</h3>
                    <p>
                      {e.venue}
                      <br />
                      {e.date} · <b>₹{e.price}</b> onwards
                    </p>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelectedMovie(asItem)
                      }}
                    >
                      Book
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Sports Events */}
        <section id="sports" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Sports Events</h2>
              <p>Mega tournaments, leagues and stadium action across India</p>
            </div>
          </div>

          <div className="xh-eventGrid">
            {[
              { id: 1, title: "ICC Men's T20 World Cup 2026", category: 'Cricket', venue: 'India & Sri Lanka (Final: Ahmedabad)', date: '7 Feb – 8 Mar 2026', price: 999, poster: '/images/sports-icc-mens-t20-world-cup-2026.png' },
              { id: 2, title: 'Indian Premier League (IPL) 2026', category: 'Cricket', venue: 'Multiple Cities (Final: Ahmedabad)', date: 'Mar – 31 May 2026', price: 799, poster: '/images/sports-ipl-2026.webp' },
              { id: 3, title: "Women's Premier League (WPL) 2026", category: 'Cricket', venue: 'Navi Mumbai & Vadodara', date: '9 Jan – 5 Feb 2026', price: 499, poster: '/images/sports-wpl-2026.webp' },
              { id: 4, title: 'BWF World Championships 2026', category: 'Badminton', venue: 'Indira Gandhi Arena, New Delhi', date: '17 – 23 Aug 2026', price: 599, poster: '/images/sports-bwf-world-championships-2026.jpg' },
              { id: 5, title: 'Indian Super League (ISL) 2026–27', category: 'Football', venue: 'Bengaluru, Chennai, Mumbai, Goa & more', date: 'From 10 Oct 2026', price: 349, poster: '/images/sports-isl-2026-27.jpg' },
            ].map((e) => {
              const asItem: Movie = {
                id: 300 + e.id,
                title: e.title,
                language: e.category,
                genre: 'Sports Event',
                rating: 9.2,
                duration: '3h 30m',
                releaseDate: e.date,
                poster: e.poster,
                banner: e.poster,
                status: 'NOW_SHOWING',
                city,
                story: `${e.title} at ${e.venue}. Passes start from ₹${e.price} onwards.`,
                certificate: 'U',
              }
              return (
                <article
                  key={e.id}
                  className="xh-event"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMovie(asItem)}
                >
                  <img src={e.poster} alt={e.title} loading="lazy" />
                  <div className="xh-eventBody">
                    <span className="xh-eventCat">{e.category}</span>
                    <h3>{e.title}</h3>
                    <p>
                      {e.venue}
                      <br />
                      {e.date} · <b>₹{e.price}</b> onwards
                    </p>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelectedMovie(asItem)
                      }}
                    >
                      Book
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Musical Nights */}
        <section id="music" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Musical Nights</h2>
              <p>Concerts, world tours and music festivals across India</p>
            </div>
          </div>

          <div className="xh-eventGrid">
            {[
              { id: 1, title: 'Diljit Dosanjh — AURA India Tour', category: 'Concert', venue: 'Ahmedabad, Mumbai, Bengaluru & more', date: 'Nov – Dec 2026', price: 1999, poster: '/images/music-diljit-dosanjh-aura-tour.jpg' },
              { id: 2, title: 'Sunburn Festival 2026', category: 'EDM Festival', venue: 'Mahalaxmi Racecourse, Mumbai', date: '18 – 19 Dec 2026', price: 2499, poster: '/images/music-sunburn-festival-2026.jpg' },
              { id: 3, title: 'Rolling Loud India 2026', category: 'Hip-Hop', venue: 'Loud Park, Kharghar, Navi Mumbai', date: '12 – 13 Dec 2026', price: 2999, poster: '/images/music-rolling-loud-india-2026.png' },
              { id: 4, title: 'Fred again.. — India Tour', category: 'Live Electronic', venue: 'Gurugram, Mumbai & Bengaluru', date: '5 – 13 Dec 2026', price: 2299, poster: '/images/music-fred-again-india-tour.jpg' },
              { id: 5, title: 'HOME Festival 2026', category: 'Festival', venue: 'Vagator, Goa (Arijit Singh, Karan Aujla)', date: '29 – 30 Dec 2026', price: 3499, poster: '/images/music-home-festival-goa-2026.jpg' },
            ].map((e) => {
              const asItem: Movie = {
                id: 400 + e.id,
                title: e.title,
                language: e.category,
                genre: 'Musical Night',
                rating: 9.3,
                duration: '4h 00m',
                releaseDate: e.date,
                poster: e.poster,
                banner: e.poster,
                status: 'NOW_SHOWING',
                city,
                story: `${e.title} at ${e.venue}. Tickets start from ₹${e.price} onwards.`,
                certificate: 'UA',
              }
              return (
                <article
                  key={e.id}
                  className="xh-event"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMovie(asItem)}
                >
                  <img src={e.poster} alt={e.title} loading="lazy" />
                  <div className="xh-eventBody">
                    <span className="xh-eventCat">{e.category}</span>
                    <h3>{e.title}</h3>
                    <p>
                      {e.venue}
                      <br />
                      {e.date} · <b>₹{e.price}</b> onwards
                    </p>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelectedMovie(asItem)
                      }}
                    >
                      Book
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Comedy & Stand-up */}
        <section id="comedy" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Comedy Events</h2>
              <p>Stand-up specials, world tours and comedy festivals across India</p>
            </div>
          </div>

          <div className="xh-eventGrid">
            {[
              { id: 1, title: 'Russell Peters — Relax World Tour', category: 'Comedy', venue: 'Delhi, Mumbai, Bengaluru, Chennai & more', date: '15 – 29 Mar 2026', price: 1499, poster: '/images/comedy-russell-peters-relax-tour.jpg' },
              { id: 2, title: 'HAHAKAAR Comedy Festival', category: 'Festival', venue: 'Mukesh Mills, Mumbai', date: '12 – 13 Dec 2026', price: 999, poster: '/images/comedy-hahakaar-mumbai.webp' },
              { id: 3, title: 'Vir Das — Sounds of India Tour', category: 'Stand-up', venue: 'Chennai, Kochi & more', date: 'Oct – Dec 2026', price: 899, poster: '/images/comedy-vir-das-sounds-of-india.jpg' },
              { id: 4, title: 'Munawar Faruqui — Beedi', category: 'Stand-up', venue: 'Sophia Bhabha Auditorium, Mumbai', date: '29 Nov 2026', price: 799, poster: '/images/comedy-munawar-faruqui-beedi.png' },
              { id: 5, title: 'Anubhav Singh Bassi — Kisi Ko Mat Batana', category: 'Stand-up', venue: 'New Delhi', date: '11 – 12 Oct 2026', price: 999, poster: '/images/comedy-anubhav-singh-bassi-kisi-ko-mat-batana.jpg' },
            ].map((e) => {
              const asItem: Movie = {
                id: 500 + e.id,
                title: e.title,
                language: e.category,
                genre: 'Comedy Event',
                rating: 9.0,
                duration: '2h 00m',
                releaseDate: e.date,
                poster: e.poster,
                banner: e.poster,
                status: 'NOW_SHOWING',
                city,
                story: `${e.title} at ${e.venue}. Tickets start from ₹${e.price} onwards.`,
                certificate: 'A',
              }
              return (
                <article
                  key={e.id}
                  className="xh-event"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMovie(asItem)}
                >
                  <img src={e.poster} alt={e.title} loading="lazy" />
                  <div className="xh-eventBody">
                    <span className="xh-eventCat">{e.category}</span>
                    <h3>{e.title}</h3>
                    <p>
                      {e.venue}
                      <br />
                      {e.date} · <b>₹{e.price}</b> onwards
                    </p>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation()
                        setSelectedMovie(asItem)
                      }}
                    >
                      Book
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* Offers — ticket-stub coupon cards */}
        <section id="offers" className="xh-section">
          <div className="xh-secHead">
            <div>
              <h2>Offers for you</h2>
              <p>Tap any code to copy and apply at checkout</p>
            </div>
          </div>

          <div className="xh-offerGrid">
            {data.offers.map((o) => (
              <article key={o.id} className="xh-offer">
                <div>
                  <span className="xh-offerTag">CINESEAT OFFER</span>
                  <h3>{o.title}</h3>
                  <p>{o.description}</p>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(o.code)
                    setNotice('Offer code ' + o.code + ' copied.')
                  }}
                >
                  {o.code} · Copy
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="xh-footer">
        <span>© 2026 CineSeat. All rights reserved.</span>
        <span>Movies · Live Events · Theatres · Offers</span>
      </footer>

      {notice && <div className="xh-toast">{notice}</div>}
    </div>
  )
}
