import { useEffect, useRef, useState } from 'react'
import Home from './Home'
import AdminPortal from './AdminPortal'

type Screen = 'welcome' | 'auth' | 'otp' | 'forgot' | 'home'

const posters = [
  {
    img: '/images/king.webp',
    hero: '/images/king.webp',
    title: 'King',
    line1: 'KING',
    line2: '',
    meta: 'Hindi · Action Thriller',
    genre: 'Action · Thriller',
    rating: '24 Dec 2026',
    year: '2026',
    director: 'Siddharth Anand',
    cast: 'Shah Rukh Khan, Suhana Khan, Deepika Padukone, Abhishek Bachchan',
    story: 'A ruthless assassin trains a young woman seeking revenge for her parents’ deaths, pulling them deep into the criminal underworld and forcing him to confront his violent past.',
  },
  {
    img: '/images/jailer%202.jpg',
    hero: '/images/jailer%202.jpg',
    title: 'Jailer 2',
    line1: 'JAILER',
    line2: '2',
    meta: 'Tamil · Action Comedy',
    genre: 'Action · Comedy',
    rating: '15 Oct 2026',
    year: '2026',
    director: 'Nelson Dilipkumar',
    cast: 'Rajinikanth, S. J. Suryah, Ramya Krishnan, Yogi Babu',
    story: 'Set three months after the events of Jailer, “Tiger” Muthuvel Pandian returns to dismantle the broader hierarchy of the idol-smuggling syndicate he previously targeted.',
  },
  {
    img: '/images/karuppu.jpg',
    hero: '/images/karuppu.jpg',
    title: 'Karuppu',
    line1: 'KARUPPU',
    line2: '',
    meta: 'Tamil · Fantasy Action',
    genre: 'Fantasy · Action Drama',
    rating: '2026',
    year: '2026',
    director: 'RJ Balaji',
    cast: 'Suriya, Trisha Krishnan, RJ Balaji, Indrans',
    story: 'A Tamil-language fantasy action drama backed by Dream Warrior Pictures, featuring music composed by Sai Abhyankkar and cinematography by G. K. Vishnu.',
  },
  {
    img: '/images/JN.webp',
    hero: '/images/JN.webp',
    title: 'Jana Nayagan',
    line1: 'JANA',
    line2: 'NAYAGAN',
    meta: 'Tamil · Political Action',
    genre: 'Political · Action Drama',
    rating: '23 Jul 2026',
    year: '2026',
    director: 'H. Vinoth',
    cast: 'Vijay, Bobby Deol, Pooja Hegde, Mamitha Baiju',
    story: 'In Vijay’s 69th and final film, a former Tamil Nadu Police Inspector mentors a deceased friend’s daughter to join the Indian Army while confronting corrupt forces threatening democracy.',
  },
  {
    img: '/images/doomsday.webp',
    hero: '/images/doomsday.webp',
    title: 'Avengers: Doomsday',
    line1: 'AVENGERS:',
    line2: 'DOOMSDAY',
    meta: 'English · Superhero',
    genre: 'Sci-Fi · Superhero',
    rating: '18 Dec 2026',
    year: '2026',
    director: 'Anthony & Joe Russo',
    cast: 'Robert Downey Jr., Pedro Pascal, Chris Evans, Chris Hemsworth',
    story: 'As the multiverse collapses, the Avengers, the Fantastic Four, and the X-Men converge from across realities to unite against Victor von Doom / Doctor Doom.',
  },
]

async function api(path: string, body: any) {
  const r = await fetch('/api/auth' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.message || 'Something went wrong. Please try again.')
  return d
}

export default function App() {
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('cineseat-user') || 'null')
    } catch {
      return null
    }
  })
  const [screen, setScreen] = useState<Screen>(() => (user ? 'home' : 'welcome'))
  const [tab, setTab] = useState<'in' | 'up'>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [timer, setTimer] = useState(30)
  const [resetSent, setResetSent] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  const current = posters[active]

  useEffect(() => {
    if ((screen !== 'otp' && !(screen === 'forgot' && resetSent)) || timer <= 0) return
    const t = setTimeout(() => setTimer(timer - 1), 1000)
    return () => clearTimeout(t)
  }, [screen, resetSent, timer])

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setActive((a) => (a + 1) % posters.length), 5000)
    return () => clearInterval(t)
  }, [paused])

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(t)
  }, [notice])

  const go = (s: Screen) => {
    setError('')
    if (s !== 'forgot') {
      setResetSent(false)
      setNewPassword('')
    }
    setScreen(s)
  }

  async function submit(e: any) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (tab === 'up') {
        await api('/register', { name, email, mobile, password })
        setNotice('Account created. Enter the verification code sent to your email.')
        setTimer(30)
        go('otp')
      } else {
        const d = await api('/login', { email, password })
        finish(d)
      }
    } catch (err: any) {
      if (String(err.message).includes('fetch') || String(err.message).includes('Failed'))
        setError('CineSeat sign-in service is starting. Please try again in a moment.')
      else setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function finish(d: any) {
    const u = d.user || { name: name || email.split('@')[0], email }
    setUser(u)
    if (remember) localStorage.setItem('cineseat-user', JSON.stringify(u))
    if (d.accessToken) localStorage.setItem('cineseat-token', d.accessToken)
    if (u.role === 'ADMIN') {
      localStorage.setItem('cineseat-admin', JSON.stringify(u))
      if (d.accessToken) localStorage.setItem('cineseat-admin-token', d.accessToken)
    }
    go('home')
  }

  async function verify() {
    setBusy(true)
    setError('')
    try {
      const d = await api('/otp/verify', { email, code: otp.join('') })
      finish(d)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    try {
      await api('/otp/resend', { email })
      setTimer(30)
      setNotice('A new verification code has been sent.')
    } catch (err: any) {
      setError(err.message)
    }
  }

  async function forgot(e: any) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const d = await api('/forgot-password', { email })
      setOtp(['', '', '', '', '', ''])
      setTimer(30)
      setResetSent(true)
      setNotice(d.message || 'If an account exists for this email, a 6-digit reset code has been sent.')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword(e: any) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const d = await api('/reset-password', { email, code: otp.join(''), newPassword })
      setNotice(d.message || 'Password updated successfully. You can now sign in.')
      setPassword('')
      setNewPassword('')
      setOtp(['', '', '', '', '', ''])
      setResetSent(false)
      setTab('in')
      go('auth')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function resendResetCode() {
    setError('')
    try {
      await api('/forgot-password', { email })
      setTimer(30)
      setNotice('A new reset code has been sent.')
    } catch (err: any) {
      setError(err.message)
    }
  }

  function social(p: string) {
    setNotice(p + ' sign-in will open in a secure window.')
  }

  const signOut = () => {
    localStorage.removeItem('cineseat-user')
    localStorage.removeItem('cineseat-token')
    setUser(null)
    go('welcome')
  }

  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/admin' || window.location.search.includes('admin=true'))

  if (isAdminRoute || (screen === 'home' && user?.role === 'ADMIN')) {
    return <AdminPortal />
  }

  if (screen === 'home') {
    return (
      <Home
        user={user}
        onSignOut={signOut}
        onSignIn={() => {
          setTab('in')
          go('auth')
        }}
      />
    )
  }

  return (
    <div
      className="stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Full-bleed ambient blurred backdrop (fills 100% of any aspect ratio) */}
      <div className="backdropLayer" aria-hidden="true">
        {posters.map((p, i) => (
          <div
            key={p.title}
            className={'backdropImg' + (i === active ? ' is-active' : '')}
            style={{ backgroundImage: `url(${p.hero})` }}
          />
        ))}
        <div className="backdropScrim" />
        <div className="backdropGlow" />
      </div>

      {/* Unified full-width single-line navbar */}
      <header className="navbar">
        <button className="brandBtn" onClick={() => go(user ? 'home' : 'welcome')} aria-label="CineSeat Home">
          <Logo />
        </button>

        <nav className="navLinks" aria-label="Main navigation">
          <a
            className={screen === 'welcome' || screen === 'home' ? 'active' : ''}
            onClick={() => go(user ? 'home' : 'welcome')}
          >
            Home
          </a>
          <a onClick={() => setNotice('Movies catalog opens in the next phase.')}>Movies</a>
          <a onClick={() => setNotice('Theatre listings open in the next phase.')}>Theatres</a>
          <a onClick={() => setNotice('My Tickets will appear here once you book a show.')}>My Tickets</a>
        </nav>

        <div className="navActions">
          <button
            className="helpBtn"
            onClick={() => setNotice('Need help? Check your email or console for your OTP code.')}
          >
            <HelpIcon />
            <span>Help</span>
          </button>

          {screen === 'home' ? (
            <button className="navCta" onClick={signOut}>
              {user ? `Sign out · ${user.name}` : 'Sign in'}
            </button>
          ) : screen !== 'auth' ? (
            <button
              className="navCta"
              onClick={() => {
                setTab('in')
                go('auth')
              }}
            >
              Sign in
            </button>
          ) : (
            <button
              className="navCta subtle"
              onClick={() => {
                setUser(null)
                go('home')
              }}
            >
              Guest view
            </button>
          )}
        </div>
      </header>

      {/* Main viewport content — always fits within 100vh on desktop */}
      {screen === 'home' ? (
        <main className="homeMain">
          <div className="homeIntro">
            <span className="eyebrow">
              <span className="liveDot" />
              NOW SHOWING · CHENNAI
            </span>
            <h1>{user ? `Welcome back, ${user.name}.` : 'Welcome to CineSeat.'}</h1>
            <p className="homeSub">
              Movies, theatres and live seat maps are coming in the next phase. Your account is ready for booking.
            </p>
          </div>

          <div className="homeGrid">
            {posters.map((p, i) => (
              <figure
                key={p.title}
                className={'movieCard' + (i === active ? ' is-selected' : '')}
                onClick={() => setActive(i)}
              >
                <div className="movieThumb">
                  <img src={p.img} alt={p.title} />
                  <span className="ratingPill">{p.rating}</span>
                </div>
                <figcaption>
                  <div className="movieText">
                    <b>{p.title}</b>
                    <span>{p.meta}</span>
                  </div>
                  <button
                    className="bookMini"
                    onClick={(e) => {
                      e.stopPropagation()
                      setNotice(`Booking for "${p.title}" starts in the next phase.`)
                    }}
                  >
                    Book
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        </main>
      ) : screen === 'welcome' ? (
        <main className="welcomeMain">
          <div className="welcomeStage">
            <div className="welcomeHero" key={active}>
              <span className="eyebrow">
                <span className="liveDot" />
                NOW SHOWING · {current.year}
              </span>
              <h1 className="heroTitle">
                {current.line1}
                {current.line2 && (
                  <>
                    <br />
                    <span>{current.line2}</span>
                  </>
                )}
              </h1>

              <div className="metaRow">
                <span className="metaRating">{current.rating}</span>
                <span className="metaDot" />
                <span>{current.meta}</span>
                <span className="metaDot" />
                <span>Dir. {current.director}</span>
              </div>

              <p className="heroStory">{current.story}</p>
              <p className="heroCredits">
                <b>Starring:</b> {current.cast}
              </p>

              <div className="welcomeCtas">
                <button
                  className="btnPrimary"
                  onClick={() => {
                    setTab('in')
                    go('auth')
                  }}
                >
                  Get started <ArrowIcon />
                </button>
                <button
                  className="btnGlass"
                  onClick={() => {
                    setUser(null)
                    go('home')
                  }}
                >
                  Continue as guest
                </button>
              </div>

              <div className="trustBar">
                <div className="trustItem">
                  <ShieldIcon />
                  <div>
                    <b>Secure booking</b>
                    <span>Protected checkout</span>
                  </div>
                </div>
                <div className="trustItem">
                  <TicketIcon />
                  <div>
                    <b>Instant e-tickets</b>
                    <span>QR code entry</span>
                  </div>
                </div>
                <div className="trustItem">
                  <SparkIcon />
                  <div>
                    <b>Member rewards</b>
                    <span>Points on every seat</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="heroPosterFrame" key={'poster-' + active}>
              <img src={current.img} alt={current.title} />
            </div>
          </div>

          <aside className="posterDock" aria-label="Featured films">
            <div className="dockHeader">
              <span>FEATURED LINEUP</span>
              <div className="dockProgress">
                {posters.map((p, i) => (
                  <button
                    key={p.title}
                    aria-label={p.title}
                    className={i === active ? 'on' : ''}
                    onClick={() => setActive(i)}
                  >
                    {i === active && !paused && <span key={active} className="barFill" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="dockStrip">
              {posters.map((p, i) => (
                <button
                  key={p.title}
                  className={'dockCard' + (i === active ? ' is-active' : '')}
                  onClick={() => setActive(i)}
                >
                  <img src={p.img} alt={p.title} />
                  <div className="dockMeta">
                    <b>{p.title}</b>
                    <span>
                      {p.rating} · {p.genre.split(' · ')[0]}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </aside>
        </main>
      ) : (
        <main className="authMain">
          {/* Left editorial cinema info */}
          <section className="authShowcase">
            <div className="showcaseInfo" key={active}>
              <span className="eyebrow">
                <span className="liveDot" />
                FEATURED TONIGHT
              </span>
              <h2>{current.title}</h2>
              <div className="metaRow">
                <span className="metaRating">{current.rating}</span>
                <span className="metaDot" />
                <span>{current.meta}</span>
                <span className="metaDot" />
                <span>Dir. {current.director}</span>
              </div>
              <p>{current.story}</p>
              <p className="heroCredits">
                <b>Starring:</b> {current.cast}
              </p>
            </div>

            <div className="showcaseThumbs">
              {posters.map((p, i) => (
                <button
                  key={p.title}
                  className={'miniThumb' + (i === active ? ' is-active' : '')}
                  onClick={() => setActive(i)}
                  title={p.title}
                >
                  <img src={p.img} alt={p.title} />
                </button>
              ))}
            </div>
          </section>

          {/* Right compact frosted-glass auth card (fits 100vh with zero scroll) */}
          <section className="authCard" key={screen + tab}>
            {screen === 'auth' && (
              <>
                <div className="cardHead">
                  <h2>{tab === 'in' ? 'Welcome back' : 'Create account'}</h2>
                  <p>
                    {tab === 'in'
                      ? 'Sign in to choose your seats and access your tickets.'
                      : 'Join CineSeat for instant e-tickets and rewards.'}
                  </p>
                </div>

                <div className="segmented">
                  <button
                    type="button"
                    className={tab === 'in' ? 'active' : ''}
                    onClick={() => {
                      setError('')
                      setTab('in')
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    className={tab === 'up' ? 'active' : ''}
                    onClick={() => {
                      setError('')
                      setTab('up')
                    }}
                  >
                    Create Account
                  </button>
                </div>

                <form className="authForm" onSubmit={submit}>
                  {tab === 'up' && (
                    <div className="twoCol">
                      <div className="inputGroup">
                        <label>Full name</label>
                        <div className="field">
                          <UserIcon />
                          <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                          />
                        </div>
                      </div>
                      <div className="inputGroup">
                        <label>Mobile number</label>
                        <div className="field">
                          <PhoneIcon />
                          <input
                            required
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value)}
                            placeholder="+91 98765 43210"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="inputGroup">
                    <label>Email address</label>
                    <div className="field">
                      <MailIcon />
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div className="inputGroup">
                    <div className="labelRow">
                      <label>Password</label>
                      {tab === 'in' && (
                        <a className="inlineLink" onClick={() => go('forgot')}>
                          Forgot password?
                        </a>
                      )}
                    </div>
                    <div className="field">
                      <LockIcon />
                      <input
                        required
                        minLength={8}
                        type={show ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 8 characters"
                      />
                      <button
                        type="button"
                        className="eyeBtn"
                        onClick={() => setShow(!show)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                      >
                        <EyeIcon off={show} />
                      </button>
                    </div>
                  </div>

                  {tab === 'in' && (
                    <label className="checkRow">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                      />
                      <span>Keep me signed in</span>
                    </label>
                  )}

                  {error && <p className="errorBox">{error}</p>}

                  <button className="btnPrimary full" disabled={busy}>
                    {busy ? 'Please wait…' : tab === 'in' ? 'Sign In' : 'Create Account'}
                    <ArrowIcon />
                  </button>
                </form>

                <div className="divider">or continue with</div>

                <div className="socialRow">
                  <button type="button" onClick={() => social('Google')}>
                    <span className="gBadge">G</span> Google
                  </button>
                  <button type="button" onClick={() => social('Apple')}>
                    <AppleIcon /> Apple
                  </button>
                </div>

                <p className="cardSwitch">
                  {tab === 'in' ? (
                    <>
                      New to CineSeat? <a onClick={() => setTab('up')}>Create an account</a>
                    </>
                  ) : (
                    <>
                      Already have an account? <a onClick={() => setTab('in')}>Sign in</a>
                    </>
                  )}
                </p>
              </>
            )}

            {screen === 'otp' && (
              <>
                <button className="backLink" onClick={() => go('auth')}>
                  ← Back
                </button>
                <div className="cardHead">
                  <span className="eyebrow compact">VERIFY ACCOUNT</span>
                  <h2>Enter the 6-digit code</h2>
                  <p>
                    Sent to <b>{email}</b>. Expires in 5 minutes.
                  </p>
                </div>

                <div className="otpRow">
                  {otp.map((v, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        refs.current[i] = el
                      }}
                      value={v}
                      inputMode="numeric"
                      maxLength={1}
                      onChange={(e) => {
                        const d = e.target.value.replace(/\D/g, '')
                        const n = [...otp]
                        n[i] = d
                        setOtp(n)
                        if (d && i < 5) refs.current[i + 1]?.focus()
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !otp[i] && i > 0) refs.current[i - 1]?.focus()
                      }}
                      onPaste={(e) => {
                        e.preventDefault()
                        const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                        setOtp(
                          t
                            .padEnd(6, ' ')
                            .split('')
                            .map((c) => c.trim())
                        )
                      }}
                    />
                  ))}
                </div>

                {error && <p className="errorBox">{error}</p>}

                <button
                  className="btnPrimary full"
                  disabled={busy || otp.join('').length < 6}
                  onClick={verify}
                >
                  {busy ? 'Verifying…' : 'Verify & Continue'}
                  <ArrowIcon />
                </button>

                <p className="cardSwitch">
                  {timer > 0 ? `Resend code in ${timer}s` : <a onClick={resend}>Resend code</a>}
                </p>
              </>
            )}

            {screen === 'forgot' && (
              <>
                <button className="backLink" onClick={() => go('auth')}>
                  ← Back to sign in
                </button>
                <div className="cardHead">
                  <span className="eyebrow compact">PASSWORD RESET</span>
                  <h2>{resetSent ? 'Set a new password' : 'Forgot password?'}</h2>
                  <p>
                    {resetSent ? (
                      <>
                        Enter the 6-digit code sent to <b>{email}</b> and your new password.
                      </>
                    ) : (
                      'Enter your account email and we will send a 6-digit reset code.'
                    )}
                  </p>
                </div>

                {!resetSent ? (
                  <form className="authForm" onSubmit={forgot}>
                    <div className="inputGroup">
                      <label>Email address</label>
                      <div className="field">
                        <MailIcon />
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                        />
                      </div>
                    </div>
                    {error && <p className="errorBox">{error}</p>}
                    <button className="btnPrimary full" disabled={busy}>
                      {busy ? 'Sending…' : 'Send reset code'}
                      <ArrowIcon />
                    </button>
                  </form>
                ) : (
                  <form className="authForm" onSubmit={resetPassword}>
                    <div className="otpRow">
                      {otp.map((v, i) => (
                        <input
                          key={i}
                          ref={(el) => {
                            refs.current[i] = el
                          }}
                          value={v}
                          inputMode="numeric"
                          maxLength={1}
                          onChange={(e) => {
                            const d = e.target.value.replace(/\D/g, '')
                            const n = [...otp]
                            n[i] = d
                            setOtp(n)
                            if (d && i < 5) refs.current[i + 1]?.focus()
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Backspace' && !otp[i] && i > 0) refs.current[i - 1]?.focus()
                          }}
                          onPaste={(e) => {
                            e.preventDefault()
                            const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
                            setOtp(
                              t
                                .padEnd(6, ' ')
                                .split('')
                                .map((c) => c.trim())
                            )
                          }}
                        />
                      ))}
                    </div>

                    <div className="inputGroup">
                      <label>New password</label>
                      <div className="field">
                        <LockIcon />
                        <input
                          required
                          minLength={8}
                          type={show ? 'text' : 'password'}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Min. 8 characters"
                        />
                        <button
                          type="button"
                          className="eyeBtn"
                          onClick={() => setShow(!show)}
                          aria-label={show ? 'Hide password' : 'Show password'}
                        >
                          <EyeIcon off={show} />
                        </button>
                      </div>
                    </div>

                    {error && <p className="errorBox">{error}</p>}

                    <button
                      className="btnPrimary full"
                      disabled={busy || otp.join('').length < 6}
                    >
                      {busy ? 'Updating…' : 'Reset password'}
                      <ArrowIcon />
                    </button>

                    <p className="cardSwitch">
                      {timer > 0 ? (
                        `Resend code in ${timer}s`
                      ) : (
                        <a onClick={resendResetCode}>Resend code</a>
                      )}
                    </p>
                  </form>
                )}
              </>
            )}
          </section>
        </main>
      )}

      {notice && <div className="toast">{notice}</div>}
    </div>
  )
}

function Logo() {
  return (
    <span className="brand">
      <span className="brandMark">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13l11-6.5-11-6.5z" />
        </svg>
      </span>
      <span className="brandWord">
        Cine<em>Seat</em>
      </span>
    </span>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg viewBox="0 0 20 20" width="13" height="13" fill="currentColor">
      <path d="M10 1.8l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.4l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.8z" />
    </svg>
  )
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="10" r="8" />
      <path d="M7.6 7.8a2.5 2.5 0 0 1 4.7.8c0 1.6-2.3 2-2.3 3.4M10 14.5h.01" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}

function TicketIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" />
      <path d="M13 6v2M13 11v2M13 16v2" />
    </svg>
  )
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="10" cy="6.8" r="3.2" />
      <path d="M3.8 16.5c.8-2.9 3.2-4.5 6.2-4.5s5.4 1.6 6.2 4.5" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2.5" width="10" height="15" rx="2" />
      <path d="M9.5 14.5h1" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="4" width="15" height="12" rx="2" />
      <path d="M3.5 5.5L10 10.5l6.5-5" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="9" width="12" height="8" rx="2" />
      <path d="M6.8 9V6.8a3.2 3.2 0 0 1 6.4 0V9" />
    </svg>
  )
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
      <circle cx="10" cy="10" r="2.2" />
      {off && <path d="M3.5 16.5L16.5 3.5" />}
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
      <path d="M13.6 10.5c0-2 1.6-3 1.7-3-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6 1.2 0 1.6.6 2.6.6 1.1 0 1.8-1 2.4-2 .8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3.1zM11.6 4.7c.6-.7.9-1.6.8-2.6-.8 0-1.8.5-2.4 1.2-.5.6-.9 1.6-.8 2.5.9.1 1.9-.4 2.4-1.1z" />
    </svg>
  )
}
