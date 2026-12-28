import { useEffect, useMemo, useState } from 'react'
import './checkout.css'

type FoodItem = {
  id: string
  name: string
  category: string
  price: number
  desc: string
}

export type CheckoutProps = {
  showId: string
  movieTitle: string
  moviePoster?: string
  theatreName: string
  showTime: string
  format: string
  dateLabel: string
  seats: string[]
  seatTotal: number
  holder: string
  initialTimer: number
  onBack: () => void
  onDone: () => void
}

const DEFAULT_FOOD: FoodItem[] = [
  { id: 'popcorn-reg', name: 'Salted Popcorn (Regular)', category: 'Popcorn', price: 190, desc: 'Freshly popped golden kernels with classic sea salt' },
  { id: 'popcorn-caramel', name: 'Caramel Cheese Mix', category: 'Popcorn', price: 280, desc: 'Sweet caramel meets rich cheddar crunch' },
  { id: 'combo-couple', name: 'Couple Combo', category: 'Combos', price: 490, desc: '1 Large Popcorn + 2 Cold Drinks (500ml)' },
  { id: 'nachos', name: 'Loaded Nachos', category: 'Snacks', price: 240, desc: 'Crispy tortilla chips with warm cheese & salsa' },
  { id: 'pepsi', name: 'Chilled Cola (500ml)', category: 'Drinks', price: 130, desc: 'Ice-cold fountain beverage' },
  { id: 'coffee', name: 'Iced Mocha', category: 'Drinks', price: 180, desc: 'Smooth espresso blended with dark chocolate' },
]

const CONVENIENCE_FEE = 30

export default function Checkout({
  showId,
  movieTitle,
  moviePoster,
  theatreName,
  showTime,
  format,
  dateLabel,
  seats,
  seatTotal,
  holder,
  initialTimer,
  onBack,
  onDone,
}: CheckoutProps) {
  const [food, setFood] = useState<FoodItem[]>(DEFAULT_FOOD)
  const [qty, setQty] = useState<Record<string, number>>({})
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState('')
  const [discount, setDiscount] = useState(0)
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'WALLET'>('UPI')
  const [timer, setTimer] = useState(initialTimer > 0 ? initialTimer : 300)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmation, setConfirmation] = useState<any>(null)

  // Stable idempotency key per checkout session to prevent duplicate charges
  const idempotencyKey = useMemo(
    () => `idem-${holder}-${showId}-${seats.join('-')}-${Date.now()}`,
    [holder, showId, seats]
  )

  useEffect(() => {
    fetch('/api/booking/food')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d) && d.length) setFood(d)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (confirmation || timer <= 0) return
    const t = setTimeout(() => setTimer((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [timer, confirmation])

  const showToast = (msg: string) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 3500)
  }

  const changeQty = (id: string, delta: number) => {
    setQty((prev) => {
      const next = Math.max(0, Math.min(10, (prev[id] || 0) + delta))
      return { ...prev, [id]: next }
    })
  }

  const foodTotal = useMemo(
    () => food.reduce((sum, item) => sum + item.price * (qty[item.id] || 0), 0),
    [food, qty]
  )

  const foodSummary = useMemo(
    () =>
      food
        .filter((f) => (qty[f.id] || 0) > 0)
        .map((f) => `${qty[f.id]}x ${f.name}`)
        .join(', '),
    [food, qty]
  )

  const applyCoupon = async (rawCode?: string) => {
    const code = (rawCode ?? couponInput).trim().toUpperCase()
    if (!code) return
    setCouponInput(code)
    setError('')
    try {
      const r = await fetch('/api/booking/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, seatTotal, foodTotal }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d.valid) {
        setAppliedCoupon('')
        setDiscount(0)
        setError(d.message || 'Invalid coupon code or minimum order not met.')
        return
      }
      setAppliedCoupon(d.code)
      setDiscount(d.discount)
      showToast(d.message)
    } catch {
      const subtotal = seatTotal + foodTotal
      const localDisc =
        code === 'CINE150' && subtotal >= 300
          ? 150
          : code === 'WEEKEND20' && subtotal > 0
            ? Math.min(200, Math.round(subtotal * 0.2))
            : code === 'POPCORN' && foodTotal >= 150
              ? 100
              : 0
      if (localDisc <= 0) {
        setError('Invalid coupon code or minimum order not met.')
        return
      }
      setAppliedCoupon(code)
      setDiscount(localDisc)
      showToast(`Coupon ${code} applied! Saved ₹${localDisc}.`)
    }
  }

  const grandTotal = Math.max(0, seatTotal + foodTotal - discount + CONVENIENCE_FEE)
  const mins = Math.floor(timer / 60)
  const secs = String(timer % 60).padStart(2, '0')

  const completeBooking = async (methodUsed: string) => {
    const r = await fetch('/api/booking/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey,
        showId,
        movieTitle,
        theatreName,
        showTime,
        format,
        dateLabel,
        holder,
        seats,
        foodSummary,
        seatTotal,
        foodTotal,
        couponCode: appliedCoupon,
        paymentMethod: methodUsed,
      }),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) {
      setError(d.message || 'Payment failed. Please try again.')
      return
    }
    setConfirmation(d)
  }

  const payNow = async () => {
    setBusy(true)
    setError('')
    try {
      const orderRes = await fetch('/api/booking/payment/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: grandTotal }),
      })
      const order = await orderRes.json().catch(() => ({}))
      const RazorpayCtor = (window as any).Razorpay
      if (orderRes.ok && order.orderId && RazorpayCtor) {
        const rzp = new RazorpayCtor({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency || 'INR',
          name: 'CineSeat',
          description: `${movieTitle} · ${seats.join(', ')}`,
          order_id: order.orderId,
          prefill: { email: holder.includes('@') ? holder : '' },
          theme: { color: '#ff453a' },
          handler: async (resp: any) => {
            try {
              const vRes = await fetch('/api/booking/payment/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(resp),
              })
              const vData = await vRes.json().catch(() => ({}))
              if (!vRes.ok || !vData.verified) {
                setError(vData.message || 'Payment verification failed.')
                setBusy(false)
                return
              }
              await completeBooking(`RAZORPAY (${paymentMethod})`)
            } catch {
              setError('Could not verify payment.')
            } finally {
              setBusy(false)
            }
          },
          modal: {
            ondismiss: () => setBusy(false),
          },
        })
        rzp.open()
        return
      }
      // Graceful fallback if Razorpay keys aren't configured yet
      await completeBooking(paymentMethod)
    } catch {
      setError('Could not reach booking-service on port 8093. Please make sure it is running.')
    } finally {
      setBusy(false)
    }
  }

  if (confirmation) {
    return (
      <div className="co-shell">
        <div className="co-successCard">
          <div className="co-check">✓</div>
          <span className="co-tag">BOOKING CONFIRMED</span>
          <h1>{confirmation.movieTitle}</h1>
          <p className="co-sub">
            {confirmation.theatreName} · {confirmation.dateLabel} · {confirmation.showTime} ({confirmation.format})
          </p>

          <div className="co-ticketMeta">
            <div>
              <span>Booking ID</span>
              <b>{confirmation.bookingCode}</b>
            </div>
            <div>
              <span>Seats</span>
              <b>{confirmation.seats}</b>
            </div>
            <div>
              <span>Total Paid</span>
              <b>₹{confirmation.grandTotal}</b>
            </div>
            <div>
              <span>Payment</span>
              <b>{confirmation.paymentMethod}</b>
            </div>
          </div>

          {confirmation.foodSummary && (
            <p className="co-foodLine">🍿 {confirmation.foodSummary}</p>
          )}

          <button className="co-payBtn" onClick={onDone}>
            Back to Home →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="co-shell">
      <header className="co-nav">
        <button className="co-backBtn" onClick={onBack}>
          ← Back to Seats
        </button>
        <div className="co-navTitle">
          <b>Food, Offers & Checkout</b>
          <span>{movieTitle} · {seats.join(', ')}</span>
        </div>
        <div className="co-timer">🔒 {mins}:{secs}</div>
      </header>

      <main className="co-layout">
        {/* Left column: Food, Coupons, Payment */}
        <section className="co-left">
          <div className="co-panel">
            <div className="co-panelHead">
              <h2>Grab a Bite</h2>
              <span>Optional cinema add-ons</span>
            </div>
            <div className="co-foodGrid">
              {food.map((item) => {
                const count = qty[item.id] || 0
                return (
                  <article key={item.id} className={'co-foodCard' + (count > 0 ? ' active' : '')}>
                    <div>
                      <span className="co-cat">{item.category}</span>
                      <h3>{item.name}</h3>
                      <p>{item.desc}</p>
                    </div>
                    <div className="co-foodFoot">
                      <b>₹{item.price}</b>
                      {count === 0 ? (
                        <button onClick={() => changeQty(item.id, 1)}>+ Add</button>
                      ) : (
                        <div className="co-stepper">
                          <button onClick={() => changeQty(item.id, -1)}>−</button>
                          <span>{count}</span>
                          <button onClick={() => changeQty(item.id, 1)}>+</button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          <div className="co-panel">
            <div className="co-panelHead">
              <h2>Apply Offer</h2>
              <span>Try CINE150 · WEEKEND20 · POPCORN</span>
            </div>
            <div className="co-couponRow">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter coupon code"
              />
              <button onClick={() => applyCoupon()}>Apply</button>
            </div>
            <div className="co-quickCoupons">
              {['CINE150', 'WEEKEND20', 'POPCORN'].map((c) => (
                <button
                  key={c}
                  className={appliedCoupon === c ? 'on' : ''}
                  onClick={() => applyCoupon(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="co-panel">
            <div className="co-panelHead">
              <h2>Payment Method</h2>
              <span>Protected & idempotent checkout</span>
            </div>
            <div className="co-payMethods">
              {(['UPI', 'CARD', 'WALLET'] as const).map((m) => (
                <button
                  key={m}
                  className={paymentMethod === m ? 'on' : ''}
                  onClick={() => setPaymentMethod(m)}
                >
                  {m === 'UPI' ? '⚡ UPI (GPay / PhonePe)' : m === 'CARD' ? '💳 Credit / Debit Card' : '👛 CineSeat Wallet'}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right column: Order summary */}
        <aside className="co-summary">
          <div className="co-summaryHead">
            {moviePoster && <img src={moviePoster} alt={movieTitle} />}
            <div>
              <h3>{movieTitle}</h3>
              <p>{theatreName}</p>
              <span>{dateLabel} · {showTime} · {format}</span>
            </div>
          </div>

          <div className="co-lines">
            <div>
              <span>Seats ({seats.join(', ')})</span>
              <b>₹{seatTotal}</b>
            </div>
            {foodTotal > 0 && (
              <div>
                <span>Food & Drinks</span>
                <b>₹{foodTotal}</b>
              </div>
            )}
            {discount > 0 && (
              <div className="disc">
                <span>Coupon ({appliedCoupon})</span>
                <b>−₹{discount}</b>
              </div>
            )}
            <div>
              <span>Convenience Fee</span>
              <b>₹{CONVENIENCE_FEE}</b>
            </div>
            <div className="grand">
              <span>Total Payable</span>
              <b>₹{grandTotal}</b>
            </div>
          </div>

          {error && <p className="co-error">{error}</p>}

          <button className="co-payBtn" disabled={busy || timer <= 0} onClick={payNow}>
            {busy ? 'Processing Payment…' : `Pay ₹${grandTotal} Securely →`}
          </button>
          <p className="co-secure">Idempotent key protected · No duplicate charges</p>
        </aside>
      </main>

      {notice && <div className="co-toast">{notice}</div>}
    </div>
  )
}
