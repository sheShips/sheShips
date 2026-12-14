import { useEffect, useMemo, useRef, useState } from 'react'
import { revealOnScroll } from '../../lib/motion'
import { useGsap } from '../../hooks/useGsap'
import { LUMA } from '../../lib/luma'
import { EVENT_LD_ID, eventSchemaJson } from '../../lib/eventSchema'
import logo from '../../assets/logo.png'
import styles from './EventSec.module.css'

const MAX_TIMER = 2147483647
const GENERATED = import.meta.glob('../../generated/events.json', { eager: true, import: 'default' })
const feed = Object.values(GENERATED)[0] ?? null

function readEvents(source) {
  if (!source || !Array.isArray(source.events)) return null
  return source.events
    .map((event) => ({ ...event, startTime: Date.parse(event.start), endTime: Date.parse(event.end || event.start) }))
    .filter((event) => Number.isFinite(event.startTime) && Number.isFinite(event.endTime))
}

function useLiveFeed(initial) {
  const [data, setData] = useState(initial)

  useEffect(() => {
    let cancelled = false
    let lastLoad = 0
    const load = () => {
      lastLoad = Date.now()
      fetch(`${import.meta.env.BASE_URL}${LUMA.liveFeed}`, { headers: { accept: 'application/json' } })
        .then((response) => (response.ok ? response.json() : null))
        .then((json) => {
          if (!cancelled && json && Array.isArray(json.events)) setData(json)
        })
        .catch(() => {})
    }
    load()
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad > 300000) load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return data
}

function useUpcoming(source) {
  const all = useMemo(() => readEvents(source), [source])
  const [now, setNow] = useState(() => Date.now())

  const upcoming = useMemo(
    () => (all ? all.filter((event) => event.endTime > now).sort((a, b) => a.startTime - b.startTime) : null),
    [all, now],
  )

  useEffect(() => {
    if (!upcoming || !upcoming.length) return undefined
    const nextEnd = Math.min(...upcoming.map((event) => event.endTime))
    const delay = Math.min(Math.max(nextEnd - Date.now(), 0) + 1000, MAX_TIMER)
    const timer = window.setTimeout(() => setNow(Date.now()), delay)
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(Date.now())
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [upcoming])

  return upcoming
}

function useLumaCheckout(eventId) {
  useEffect(() => {
    if (!eventId) return
    const init = () => window.luma?.initCheckout?.()
    const existing = document.getElementById(LUMA.checkoutScriptId)
    if (existing) {
      init()
      existing.addEventListener('load', init, { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = LUMA.checkoutScriptId
    script.src = LUMA.checkoutScript
    script.async = true
    script.addEventListener('load', init, { once: true })
    document.body.appendChild(script)
  }, [eventId])
}

function useEventSchema(events) {
  useEffect(() => {
    if (events === null) return undefined
    const json = eventSchemaJson(events)
    let tag = document.getElementById(EVENT_LD_ID)
    if (!json) {
      tag?.remove()
      return undefined
    }
    if (!tag) {
      tag = document.createElement('script')
      tag.type = 'application/ld+json'
      tag.id = EVENT_LD_ID
      document.head.appendChild(tag)
    }
    tag.textContent = json
    return () => tag.remove()
  }, [events])
}

export default function EventSec({ data = feed }) {
  const scope = useRef(null)
  const live = useLiveFeed(data)
  const upcoming = useUpcoming(live)
  const state = upcoming === null ? 'unknown' : upcoming.length ? 'upcoming' : 'empty'
  const next = state === 'upcoming' ? upcoming[0] : null

  useLumaCheckout(next?.id)
  useEventSchema(upcoming)

  useGsap(scope, () => {
    revealOnScroll('[data-reveal-head] > *', {
      trigger: `.${styles.events}`,
      start: 'top 72%',
    })
    revealOnScroll(`.${styles.frame}, .${styles.actions}`, {
      trigger: `.${styles.frame}`,
      start: 'top 82%',
      y: 40,
      stagger: 0.12,
    })
  }, [])

  return (
    <section className={`section ${styles.events}`} id="events" ref={scope}>
      <div className="wrap">
        <div className="section-head" data-reveal-head>
          <p className="eyebrow">Upcoming events</p>
          <h2 className="lead">See what&rsquo;s coming up.</h2>
          {state === 'empty' ? (
            <p>Always free to attend. New dates go up on Luma first.</p>
          ) : (
            <p>
              Meetups, workshops and hack days across ManaSota: Bradenton, Lakewood Ranch, Sarasota
              and everywhere between. Always free to attend.
            </p>
          )}
        </div>

        <div className={`${styles.frame} ${state === 'empty' ? styles.frameEmpty : ''}`}>
          <iframe
            className={styles.calendar}
            src={LUMA.calendarEmbed}
            title="She Ships events calendar on Luma"
            loading="lazy"
            allow="fullscreen; payment"
            aria-hidden={state === 'empty' ? 'true' : undefined}
            tabIndex={state === 'empty' ? -1 : undefined}
          />
          {state === 'empty' ? (
            <div className={styles.overlay}>
              <div className={styles.harbor} aria-hidden="true">
                <img className={styles.boat} src={logo} alt="" width="536" height="700" />
                <svg className={styles.water} viewBox="0 0 120 16" preserveAspectRatio="none">
                  <path d="M0 8 C10 2 20 2 30 8 S50 14 60 8 S80 2 90 8 S110 14 120 8 V16 H0 Z" />
                </svg>
              </div>
              <h3 className={styles.emptyTitle}>Nothing on the calendar right now.</h3>
              <p className={styles.emptyCopy}>
                The next one&rsquo;s already in the works. Follow us on Luma to hear first, or see what we&rsquo;ve been up to.
              </p>
              <div className={styles.emptyActions}>
                <a className={`btn ${styles.action}`} href={LUMA.calendarUrl} target="_blank" rel="noopener noreferrer">
                  Follow for the next event!
                </a>
                <a className={`btn btn-ghost ${styles.action}`} href="/about#gallery">
                  See past events
                </a>
              </div>
            </div>
          ) : null}
        </div>

        {state === 'empty' ? null : (
          <div className={styles.actions}>
            {next ? (
              <a
                className={`btn ${styles.action}`}
                href={next.url}
                target="_blank"
                rel="noopener noreferrer"
                data-luma-action="checkout"
                data-luma-event-id={next.id || undefined}
              >
                Register for the next event
              </a>
            ) : null}
            <a
              className={`btn btn-ghost ${styles.action}`}
              href={LUMA.calendarUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Follow on Luma
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
