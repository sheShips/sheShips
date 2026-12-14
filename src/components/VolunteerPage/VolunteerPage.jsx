import { useEffect, useRef, useState } from 'react'
import NavBar from '../NavBar/NavBar'
import Footer from '../Footer/Footer'
import { CONTACTS } from '../FaqPage/faq'
import { gsap, prefersReducedMotion, revealOnScroll } from '../../lib/motion'
import { useGsap } from '../../hooks/useGsap'
import styles from './VolunteerPage.module.css'

const URL = 'https://www.sheships.dev/volunteer'
const TITLE = 'Volunteer | She Ships, Women in Tech in Bradenton, Lakewood Ranch & Sarasota'
const DESCRIPTION =
  'Help run She Ships, the free group for female devs in Manatee and Sarasota counties: host a meetup, speak or teach, take photos, or find venues and sponsors.'

const ROLES = [
  {
    id: 'host',
    title: 'Host a meetup',
    body: 'Welcome people at the door, keep the evening moving, make sure nobody stands alone.',
    icon: (
      <>
        <circle cx="9" cy="8" r="3" />
        <circle cx="17" cy="10" r="2.4" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
        <path d="M15.4 14.6A4.6 4.6 0 0 1 20.5 19" />
      </>
    ),
  },
  {
    id: 'speak',
    title: 'Speak or teach',
    body: 'Give a short talk, run a workshop or lead a hack day on something you know.',
    icon: (
      <>
        <path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" />
        <path d="M5 11a7 7 0 0 0 14 0" />
        <path d="M12 18v3" />
      </>
    ),
  },
  {
    id: 'photos',
    title: 'Photos and socials',
    body: 'Snap photos at events and help share what we’re up to on Instagram and LinkedIn.',
    icon: (
      <>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <circle cx="12" cy="12.5" r="3.5" />
        <path d="M8 6l1.5-2h5L16 6" />
      </>
    ),
  },
  {
    id: 'venues',
    title: 'Venues and sponsors',
    body: 'Know a space or a company that would host us? Help make the introduction.',
    icon: (
      <>
        <path d="M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  },
]

const HELP = ['Hosting a meetup', 'Speaking or teaching', 'Photos and socials', 'Venues and sponsors']

function setMeta(name, content, attr = 'name') {
  let tag = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function Wheel() {
  const light = '#ffd8a3'
  return (
    <svg viewBox="-225 -225 450 450" aria-hidden="true">
      <defs>
        <linearGradient id="helm-grad" gradientUnits="userSpaceOnUse" x1="-225" y1="-225" x2="225" y2="225">
          <stop offset="0" stopColor="#fdbc69" />
          <stop offset="1" stopColor="#ef7564" />
        </linearGradient>
      </defs>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <rect x="36" y="-6" width="106" height="12" rx="6" fill="url(#helm-grad)" />
          <ellipse cx="72" cy="0" rx="7" ry="10" fill="url(#helm-grad)" />
          <ellipse cx="104" cy="0" rx="7" ry="10" fill="url(#helm-grad)" />
          <line x1="44" y1="-2.5" x2="134" y2="-2.5" stroke={light} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path
            d="M156 -9 L168 -9 C178 -9 182 -6 190 -9 C204 -15 218 -12 218 0 C218 12 204 15 190 9 C182 6 178 9 168 9 L156 9 Z"
            fill="url(#helm-grad)"
          />
          <path d="M172 -4 C182 -5 188 -6 196 -9 C206 -12 212 -9 213 -4" stroke={light} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <rect x="146" y="-12" width="16" height="24" rx="3" fill="#e9875f" />
          <rect x="149" y="-12" width="3" height="24" fill={light} opacity="0.8" />
        </g>
      ))}
      <circle r="140" fill="none" stroke="url(#helm-grad)" strokeWidth="26" />
      <circle r="151" fill="none" stroke={light} strokeWidth="3" opacity="0.85" />
      <circle r="129" fill="none" stroke={light} strokeWidth="2.5" opacity="0.6" />
      <path d="M-118 -70 A 137 137 0 0 1 -40 -131" stroke={light} strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.75" />
      <circle r="40" fill="url(#helm-grad)" />
      <circle r="29" fill="none" stroke={light} strokeWidth="4" />
      <circle r="14" fill={light} />
      <circle r="7" fill="var(--deep-1)" />
    </svg>
  )
}

export default function VolunteerPage() {
  const scope = useRef(null)
  const wheelRef = useRef(null)
  const spinRef = useRef({ angle: 0, velocity: 0, frame: 0, drag: null })
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [picked, setPicked] = useState([])
  const [note, setNote] = useState('')

  useEffect(() => {
    const prevTitle = document.title
    document.title = TITLE
    setMeta('description', DESCRIPTION)
    setMeta('og:title', TITLE, 'property')
    setMeta('og:description', DESCRIPTION, 'property')
    setMeta('og:url', URL, 'property')
    const canonical = document.head.querySelector('link[rel="canonical"]')
    const prevCanonical = canonical?.getAttribute('href')
    canonical?.setAttribute('href', URL)
    window.scrollTo(0, 0)
    return () => {
      document.title = prevTitle
      if (prevCanonical) canonical?.setAttribute('href', prevCanonical)
    }
  }, [])

  useGsap(scope, () => {
    if (!prefersReducedMotion()) {
      gsap.from(`.${styles.heroCopy} > *`, { y: 24, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' })
    }
    revealOnScroll(`.${styles.role}`, { trigger: `.${styles.roles}`, start: 'top 82%' })
    revealOnScroll(`.${styles.signupCopy} > *, .${styles.form}`, { trigger: `.${styles.signup}`, start: 'top 78%' })
  })

  const paint = () => {
    const el = wheelRef.current
    if (el) el.style.transform = `translate(-50%, -50%) rotate(${spinRef.current.angle}deg)`
  }

  const coast = () => {
    const st = spinRef.current
    cancelAnimationFrame(st.frame)
    let last = performance.now()
    const step = (now) => {
      const dt = Math.min(now - last, 40)
      last = now
      st.angle += st.velocity * dt
      st.velocity *= Math.pow(0.994, dt)
      paint()
      if (Math.abs(st.velocity) > 0.003) st.frame = requestAnimationFrame(step)
    }
    st.frame = requestAnimationFrame(step)
  }

  const pointerAngle = (event) => {
    const box = wheelRef.current.getBoundingClientRect()
    return (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI
  }

  const onPointerDown = (event) => {
    const st = spinRef.current
    cancelAnimationFrame(st.frame)
    st.velocity = 0
    st.drag = { last: pointerAngle(event), time: performance.now(), moved: 0 }
    wheelRef.current.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event) => {
    const st = spinRef.current
    if (!st.drag) return
    const now = performance.now()
    const a = pointerAngle(event)
    let delta = a - st.drag.last
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    st.angle += delta
    st.drag.moved += Math.abs(delta)
    const dt = Math.max(now - st.drag.time, 1)
    st.velocity = st.velocity * 0.6 + (delta / dt) * 0.4
    st.drag.last = a
    st.drag.time = now
    paint()
  }

  const onPointerUp = () => {
    const st = spinRef.current
    if (!st.drag) return
    const { moved, time } = st.drag
    st.drag = null
    if (moved < 4 || performance.now() - time > 90 || prefersReducedMotion()) {
      st.velocity = 0
      return
    }
    st.velocity = Math.max(-1.4, Math.min(1.4, st.velocity * 0.8))
    coast()
  }

  const onKeyDown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (prefersReducedMotion()) return
    spinRef.current.velocity = 0.6
    coast()
  }

  useEffect(() => () => cancelAnimationFrame(spinRef.current.frame), [])

  const toggle = (item) =>
    setPicked((list) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]))

  const submit = (event) => {
    event.preventDefault()
    const lines = [
      `Name: ${name}`,
      `Email: ${email}`,
      `I'd like to help with: ${picked.length ? picked.join(', ') : 'Not sure yet'}`,
      '',
      note,
    ]
    const to = CONTACTS.map((c) => c.email).join(',')
    const subject = encodeURIComponent(`Volunteering with She Ships${name ? `: ${name}` : ''}`)
    const body = encodeURIComponent(lines.join('\n'))
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`
  }

  return (
    <div ref={scope}>
      <NavBar />
      <main>
        <section className={styles.hero}>
          <div className={styles.sky} aria-hidden="true" />
          <button
            type="button"
            ref={wheelRef}
            className={styles.wheel}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
            aria-label="Spin the ship's wheel"
            style={{ transform: 'translate(-50%, -50%) rotate(0deg)' }}
          >
            <Wheel />
          </button>
          <div className={`wrap ${styles.heroCopy}`}>
            <p className="eyebrow eyebrow-center">Volunteer</p>
            <h1>Help steer the ship.</h1>
            <p className={styles.heroSub}>
              She Ships runs on people who give an evening here and there. No experience needed, just a bit of time and
              a want to make the room better for the next person who walks in.
            </p>
          </div>
        </section>

        <section className={styles.rolesSection}>
          <ul className={`wrap ${styles.roles}`}>
            {ROLES.map((role) => (
              <li key={role.id} className={styles.role}>
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--sand)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {role.icon}
                </svg>
                <h2>{role.title}</h2>
                <p>{role.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.signup}>
          <div className={`wrap ${styles.signupInner}`}>
            <div className={styles.signupCopy}>
              <p className="eyebrow">Raise your hand</p>
              <h2>Tell us how you&rsquo;d like to help.</h2>
              <p>Pick as many as you like. One of the organizers will reach out to find a fit that works with your schedule.</p>
              <p className={styles.small}>
                Rather email? Reach{' '}
                {CONTACTS.map((c, i) => (
                  <span key={c.email}>
                    {i > 0 ? ' or ' : null}
                    <a href={`mailto:${c.email}`}>{c.name}</a>
                  </span>
                ))}{' '}
                directly.
              </p>
            </div>
            <form className={styles.form} onSubmit={submit}>
              <div className={styles.row}>
                <label>
                  Name
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </label>
              </div>
              <fieldset className={styles.fieldset}>
                <legend>I&rsquo;d like to help with</legend>
                {HELP.map((item) => (
                  <label key={item} className={styles.check}>
                    <input type="checkbox" checked={picked.includes(item)} onChange={() => toggle(item)} />
                    {item}
                  </label>
                ))}
              </fieldset>
              <label>
                Anything else?
                <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Skills, ideas, availability" />
              </label>
              <button type="submit" className={`btn ${styles.submit}`}>
                Count me in
              </button>
              <p className={styles.hint}>This opens an email to the organizers with your answers filled in.</p>
            </form>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
