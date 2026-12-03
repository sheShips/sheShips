export const SITE_URL = 'https://www.sheships.dev'
export const EVENT_LD_ID = 'events-ld'

const IMAGE = `${SITE_URL}/og-image.png?v=2`
const AREA = 'Manatee and Sarasota counties'
const STATE = /^(fl|florida)(?:\s+(\d{5}(?:-\d{4})?))?$/i
const ZIP = /^\d{5}(?:-\d{4})?$/
const COUNTRY = /^(us|usa|united states(?: of america)?)$/i
const STREET = /^\d+[a-z]?\s+\S/i

export function parseLocation(text) {
  const parts = String(text || '')
    .split(/\n|,/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (!parts.length) return null

  let postalCode = ''
  const kept = []
  for (const part of parts) {
    const state = part.match(STATE)
    if (state) {
      if (state[2]) postalCode = state[2]
      continue
    }
    if (ZIP.test(part)) {
      postalCode = part
      continue
    }
    if (COUNTRY.test(part)) continue
    kept.push(part)
  }

  const streetIndex = kept.findIndex((part) => STREET.test(part))
  if (streetIndex === -1) return { name: parts.join(', '), address: null }

  const streetAddress = kept[streetIndex]
  const addressLocality = kept[streetIndex + 1] || ''
  const venue = kept.slice(0, streetIndex).join(', ')
  const address = { '@type': 'PostalAddress', streetAddress }
  if (addressLocality) address.addressLocality = addressLocality
  address.addressRegion = 'FL'
  if (postalCode) address.postalCode = postalCode
  address.addressCountry = 'US'
  return { name: venue || streetAddress, address }
}

function place(event) {
  const parsed = parseLocation(event.address || event.location)
  if (!parsed) {
    return {
      '@type': 'Place',
      name: AREA,
      address: { '@type': 'PostalAddress', addressRegion: 'FL', addressCountry: 'US' },
    }
  }
  return {
    '@type': 'Place',
    name: parsed.name,
    address: parsed.address || { '@type': 'PostalAddress', addressRegion: 'FL', addressCountry: 'US' },
  }
}

function toEventLd(event) {
  return {
    '@type': 'Event',
    '@id': `${event.url}#event`,
    name: event.title,
    url: event.url,
    startDate: event.start,
    endDate: event.end,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    isAccessibleForFree: true,
    image: [IMAGE],
    description: `${event.title}, a free She Ships meetup for women in tech in ${AREA}.`,
    organizer: { '@id': `${SITE_URL}/#org` },
    offers: {
      '@type': 'Offer',
      price: 0,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: event.url,
    },
    location: place(event),
  }
}

export function eventSchema(events) {
  if (!Array.isArray(events) || !events.length) return null
  return { '@context': 'https://schema.org', '@graph': events.slice(0, 20).map(toEventLd) }
}

export function eventSchemaJson(events) {
  const data = eventSchema(events)
  return data ? JSON.stringify(data).replace(/</g, '\\u003c') : null
}
