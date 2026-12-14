import { useEffect, useRef, useState } from 'react'
import NavBar from '../NavBar/NavBar'
import Footer from '../Footer/Footer'
import { WAVES } from '../LandingPage/LandingPage'
import { gsap, prefersReducedMotion, revealOnScroll, enableSailboat } from '../../lib/motion'
import { useGsap } from '../../hooks/useGsap'
import styles from './AboutPage.module.css'

const URL = 'https://www.sheships.dev/about'
const TITLE = 'About | She Ships, Women in Tech in Bradenton, Lakewood Ranch & Sarasota'
const DESCRIPTION =
  'She Ships is a free group for female devs in Manatee and Sarasota counties. Meet the community, see photos from our events and find out where we meet.'

const FACTS = [
  {
    id: 'where',
    label: 'Where',
    title: 'Bradenton, Lakewood Ranch and Sarasota',
    body: 'With some events in Venice, Osprey and Nokomis.',
  },
  {
    id: 'cost',
    label: 'Cost',
    title: 'Free to join',
    body: 'Most events are free too. If one ever costs anything, we say so up front.',
  },
  {
    id: 'who',
    label: 'Who',
    title: 'Any woman who codes, or wants to',
    body: 'Students, bootcamp grads, career changers, self-taught devs and seniors alike.',
  },
]

const VIDEO_ID = 'pal5pNCYsyg'

const GALLERY = [
  {
    id: 'ship-it-webinar',
    kind: 'video',
    src: '/gallery/ship-it-webinar.jpg',
    alt: 'Ship It: Building Real Products with AI, the She Ships webinar cover',
    caption: 'Ship It: Building Real Products with AI · Webinar, Nov 18, 2026',
    title: 'Ship It: Building Real Products with AI',
    cols: 3,
    rows: 6,
    ratio: '1 / 1',
  },
  {
    id: 'ship-it-panel',
    kind: 'photo',
    src: '/gallery/ship-it-panel.jpg',
    alt: 'Ship It panel flyer with Liz Myers, Andrea Griffiths and Claudia Bolivar',
    caption: 'Meet the panel: Liz Myers, Andrea Griffiths and Claudia Bolivar',
    cols: 3,
    rows: 6,
    ratio: '4 / 5',
  },
  {
    id: 'meetup-group',
    kind: 'photo',
    src: '/gallery/meetup-group.jpg',
    alt: 'Eight women from She Ships smiling together on a couch at a meetup',
    caption: 'She Ships meetup',
    cols: 6,
    rows: 7,
    ratio: '4 / 3',
  },
]

const SUN = { cx: Math.round(((44 + 12) / 124) * 1440), r: 46, show: 0.45, opacity: 0.55 }

function sunCy(d) {
  const points = [[0, Number(d.match(/^M0,(\d+)/)[1])]]
  for (const m of d.split(' L1440,')[0].matchAll(/C\S+ \S+ (\d+),(\d+)/g)) points.push([Number(m[1]), Number(m[2])])
  let y = 60
  for (let k = 1; k < points.length; k += 1) {
    if (SUN.cx <= points[k][0]) {
      const [px, py] = points[k - 1]
      const [qx, qy] = points[k]
      y = py + ((qy - py) * (SUN.cx - px)) / (qx - px)
      break
    }
  }
  return y - SUN.show * 2 * SUN.r + SUN.r
}

function seeded(text) {
  let a = 0
  for (let i = 0; i < text.length; i += 1) a = (Math.imul(a, 31) + text.charCodeAt(i)) | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function tileStyle(item) {
  const rand = seeded(item.id)
  const pick = (xs) => xs[Math.floor(rand() * xs.length)]
  return {
    '--cols': item.cols ?? pick([2, 2, 2, 3]),
    '--rows': item.rows ?? pick([2, 2, 3]),
    '--x': `${Math.round((rand() - 0.5) * 12)}px`,
    '--y': `${Math.round((rand() - 0.5) * 22)}px`,
    '--tilt': `${Math.round((rand() - 0.5) * 30) / 10}deg`,
    '--ratio': item.ratio ?? '4 / 3',
  }
}

function BoatMark() {
  return (
    <svg className={styles.boatSvg} viewBox="0 0 540 710" fill="none" aria-hidden="true">
      <path d="M180 92 L62 250 L180 408" stroke="#ffffff" strokeWidth="62" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M262 8 L524 410 L262 410 Z" fill="#ffffff" />
      <path d="M4 462 H532 L446 556 H94 Z" fill="#ffffff" />
      <rect x="18" y="594" width="480" height="38" rx="19" fill="var(--foam)" />
      <rect x="128" y="664" width="272" height="36" rx="18" fill="var(--shallow)" />
    </svg>
  )
}

function setMeta(name, content, attr = 'name') {
  let tag = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attr, name)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

export default function AboutPage() {
  const scope = useRef(null)
  const closeRef = useRef(null)
  const [playing, setPlaying] = useState(null)

  useEffect(() => {
    if (!playing) return undefined
    const opener = document.activeElement
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') setPlaying(null)
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      opener?.focus?.()
    }
  }, [playing])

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
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null
    if (target) {
      const go = () => target.scrollIntoView()
      window.setTimeout(go, 60)
      window.setTimeout(go, 600)
      window.addEventListener('load', go, { once: true })
    }
    else window.scrollTo(0, 0)
    return () => {
      document.title = prevTitle
      if (prevCanonical) canonical?.setAttribute('href', prevCanonical)
    }
  }, [])

  useGsap(scope, () => {
    const reduced = prefersReducedMotion()
    if (!reduced) {
      gsap.from(`.${styles.heroCopy} > *`, { y: 24, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' })
      gsap.from(`.${styles.wave1}`, { yPercent: 55, opacity: 0, duration: 1.3, ease: 'power3.out' })
      gsap.from(`.${styles.wave2}, .${styles.wave3}, .${styles.wave4}`, {
        yPercent: 55,
        opacity: 0,
        duration: 1.3,
        stagger: 0.09,
        delay: 0.09,
        ease: 'power3.out',
      })
    }
    revealOnScroll(`.${styles.fact}`, { trigger: `.${styles.facts}`, start: 'top 80%', stagger: 0.14 })
    revealOnScroll(`.${styles.galleryHead} > *, .${styles.tile}, .${styles.cta}`, {
      trigger: `.${styles.gallery}`,
      start: 'top 78%',
      stagger: 0.06,
    })

    const stops = []
    gsap.utils.toArray(`.${styles.fact}`).forEach((row, i) => {
      const boat = row.querySelector(`.${styles.boat}`)
      const svg = row.querySelector(`.${styles.boatSvg}`)
      if (!boat || reduced) return
      gsap.to(svg, { y: -11, rotate: 1.1, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * -1.1 })
      stops.push(
        enableSailboat(boat, row, {
          ripples: gsap.utils.toArray(row.querySelectorAll(`.${styles.ripple}`)),
          direction: i % 2 ? 1 : -1,
        })
      )
    })
    return () => stops.forEach((stop) => stop())
  })

  return (
    <div ref={scope}>
      <NavBar />
      <main>
        <section className={styles.hero}>
          <div className={styles.sky} aria-hidden="true" />
          <div className={styles.sea} aria-hidden="true">
            <div className={`${styles.sunLayer} ${styles.wave1}`}>
              <svg viewBox={WAVES[0].viewBox} preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <clipPath id="about-sun-clip">
                    <path d={`${WAVES[0].d.split(' L1440,')[0]} L1440,-600 L0,-600 Z`} />
                  </clipPath>
                  <radialGradient id="about-sun-fill" cx="50%" cy="40%" r="60%">
                    <stop offset="0" stopColor="#ffd8a3" />
                    <stop offset="0.5" stopColor="#fdbc69" />
                    <stop offset="1" stopColor="#ef7564" />
                  </radialGradient>
                </defs>
                <circle cx={SUN.cx} cy={sunCy(WAVES[0].d)} r={SUN.r} fill="url(#about-sun-fill)" opacity={SUN.opacity} clipPath="url(#about-sun-clip)" />
              </svg>
            </div>
            {WAVES.map((wave) => (
              <div key={wave.key} className={`${styles.wave} ${styles[wave.key]}`}>
                <svg viewBox={wave.viewBox} preserveAspectRatio="none" aria-hidden="true">
                  <path d={wave.d} fill={wave.fill} fillOpacity={wave.opacity} />
                </svg>
              </div>
            ))}
          </div>
          <div className={`wrap ${styles.heroInner}`}>
            <div className={styles.heroCopy}>
              <p className="eyebrow">About us</p>
              <h1>We&rsquo;re here to make waves in the community.</h1>
            </div>
            <div className={`${styles.heroCopy} ${styles.heroText}`}>
              <p>
                There are female devs building software all over Manatee and Sarasota counties, mostly on their own. She
                Ships is our attempt to fix that: free meetups, workshops and hack days where you can bring the bug
                you&rsquo;ve been staring at all week and the project you haven&rsquo;t shown anyone yet.
              </p>
              <p>Just starting out or years in, pull up a chair. Everyone&rsquo;s welcome, and nobody needs an invite.</p>
              <p className={styles.credit}>Presented by Securipolis and Whelk Works, part of ManaSota Tech Network.</p>
            </div>
          </div>
        </section>

        <section className={styles.factsSection}>
          <div className={`wrap ${styles.facts}`}>
            {FACTS.map((fact, i) => (
              <div key={fact.id} className={`${styles.fact} ${i % 2 ? styles.factRight : ''}`}>
                <div className={styles.boatStage}>
                  <span className={styles.ripple} aria-hidden="true" />
                  <button type="button" className={styles.boat} aria-label="Rock the sailboat">
                    <BoatMark />
                  </button>
                </div>
                <div className={styles.card}>
                  <p className={styles.cardLabel}>{fact.label}</p>
                  <h2 className={styles.cardTitle}>{fact.title}</h2>
                  <p className={styles.cardBody}>{fact.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.gallery} id="gallery">
          <div className="wrap">
            <div className={styles.galleryHead}>
              <p className="eyebrow">Gallery</p>
              <h2>From the logbook.</h2>
              <p>Snapshots from our meetups and webinars. More go up after every event.</p>
            </div>
            <ul className={styles.grid}>
              {GALLERY.map((item) => (
                <li key={item.id} className={`${styles.tile} ${styles[item.kind]}`} style={tileStyle(item)}>
                  {item.src ? (
                    <figure className={styles.media}>
                      <img src={item.src} alt={item.alt} loading="lazy" />
                      {item.kind === 'video' ? (
                        <button
                          type="button"
                          className={styles.play}
                          onClick={() => setPlaying(item)}
                          aria-label={`Play ${item.title}`}
                        >
                          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="var(--sand)" strokeWidth="2.5" aria-hidden="true">
                            <circle cx="32" cy="32" r="29" fill="rgba(11, 35, 49, 0.55)" />
                            <path d="M26 21l18 11-18 11z" fill="var(--sand)" />
                          </svg>
                        </button>
                      ) : null}
                      <figcaption className={styles.caption}>{item.caption}</figcaption>
                    </figure>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className={styles.cta}>
              <a className="btn" href="/#events">
                See upcoming events
              </a>
            </div>
          </div>
        </section>
      </main>
      {playing ? (
        <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={playing.title} onClick={() => setPlaying(null)}>
          <div className={styles.lightboxInner} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.close} onClick={() => setPlaying(null)} aria-label="Close video" ref={closeRef}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            <div className={styles.frame}>
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
                title={playing.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <p className={styles.lightboxCaption}>{playing.caption}</p>
          </div>
        </div>
      ) : null}
      <Footer />
    </div>
  )
}
