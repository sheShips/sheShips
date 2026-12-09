import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { chromium } from 'playwright'
import { EVENT_LD_ID, eventSchemaJson } from '../src/lib/eventSchema.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const PORT = 4179
const ORIGIN = `http://localhost:${PORT}`
const ROOT_TAG = '<div id="root"></div>'

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`prerender: could not find ${label}`)
  return html.replace(pattern, replacement)
}

function setMetaContent(html, attr, key, value) {
  const pattern = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`)
  return replaceOnce(html, pattern, `$1${escapeHtml(value)}$2`, `${attr}="${key}"`)
}

function setTitle(html, value) {
  return replaceOnce(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(value)}</title>`, 'title')
}

function fillRoot(html, markup) {
  if (markup.length < 1000) throw new Error('prerender: rendered page is nearly empty')
  if (!html.includes(ROOT_TAG)) throw new Error('prerender: could not find the empty #root')
  return html.replace(ROOT_TAG, `<div id="root">${markup}</div>`)
}

async function render(context, path) {
  const page = await context.newPage()
  await page.goto(`${ORIGIN}${path}`, { waitUntil: 'load' })
  await page.waitForSelector('#root[data-ready]', { state: 'attached' })
  await page.waitForTimeout(600)
  const result = await page.evaluate(() => {
    const meta = (selector) => document.head.querySelector(selector)?.getAttribute('content') ?? ''
    return {
      markup: document.getElementById('root').innerHTML,
      title: document.title,
      description: meta('meta[name="description"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogDescription: meta('meta[property="og:description"]'),
      ogUrl: meta('meta[property="og:url"]'),
      canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
      faqLd: document.head.querySelector('script[data-she-ships-faq]')?.textContent ?? null,
    }
  })
  await page.close()
  return result
}

async function readUpcoming() {
  try {
    const feed = JSON.parse(await readFile(resolve(root, 'src', 'generated', 'events.json'), 'utf8'))
    if (!feed || !Array.isArray(feed.events)) return null
    const now = Date.now()
    return feed.events.filter((event) => Date.parse(event.end || event.start) > now)
  } catch {
    return null
  }
}

function eventLine(event) {
  const when = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(event.start))
  const where = event.address || event.location
  return `- [${event.title}](${event.url}): ${when}${where ? `, ${where}` : ''}`
}

async function writeLlms(events) {
  if (!events || !events.length) return
  const file = resolve(dist, 'llms.txt')
  const text = await readFile(file, 'utf8')
  const section = ['## Upcoming events', '', ...events.slice(0, 20).map(eventLine)].join('\n')
  await writeFile(file, text.replace(/\n## Events\n/, `\n${section}\n\n## Events\n`))
  console.log(`[prerender] listed ${Math.min(events.length, 20)} upcoming event(s) in dist/llms.txt`)
}

async function write(path, html) {
  const file = resolve(dist, path)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, html)
  console.log(`[prerender] wrote dist/${path}`)
}

const template = await readFile(resolve(dist, 'index.html'), 'utf8')
const server = await preview({ root, logLevel: 'warn', preview: { port: PORT, strictPort: true, open: false } })
const browser = await chromium.launch()

try {
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== ORIGIN || url.pathname.endsWith('/events.php')) return route.abort()
    return route.continue()
  })

  const upcoming = await readUpcoming()
  const eventsJson = eventSchemaJson(upcoming)
  const home = await render(context, '/')
  let homeHtml = template
  if (eventsJson) {
    homeHtml = replaceOnce(homeHtml, /<\/head>/, `  <script type="application/ld+json" id="${EVENT_LD_ID}">${eventsJson}</script>\n  </head>`, '</head>')
    console.log(`[prerender] added Event schema for ${Math.min(upcoming.length, 20)} upcoming event(s)`)
  } else {
    console.log('[prerender] no upcoming events, so no Event schema')
  }
  await write('index.html', fillRoot(homeHtml, home.markup))
  await writeLlms(upcoming)

  const faq = await render(context, '/faq')
  if (!faq.faqLd) throw new Error('prerender: FAQ page did not add its FAQPage data')
  let faqHtml = setTitle(template, faq.title)
  faqHtml = setMetaContent(faqHtml, 'name', 'description', faq.description)
  faqHtml = setMetaContent(faqHtml, 'property', 'og:url', faq.ogUrl)
  faqHtml = setMetaContent(faqHtml, 'property', 'og:title', faq.ogTitle)
  faqHtml = setMetaContent(faqHtml, 'property', 'og:description', faq.ogDescription)
  faqHtml = replaceOnce(faqHtml, /(<link rel="canonical" href=")[^"]*(")/, `$1${escapeHtml(faq.canonical)}$2`, 'canonical')
  const faqLd = faq.faqLd.replace(/</g, '\\u003c')
  faqHtml = replaceOnce(faqHtml, /<\/head>/, `  <script type="application/ld+json" id="faq-ld-static">${faqLd}</script>\n  </head>`, '</head>')
  await write('faq/index.html', fillRoot(faqHtml, faq.markup))

  const privacy = await render(context, '/privacy')
  let privacyHtml = setTitle(template, privacy.title)
  privacyHtml = setMetaContent(privacyHtml, 'name', 'description', privacy.description)
  privacyHtml = setMetaContent(privacyHtml, 'property', 'og:url', privacy.ogUrl)
  privacyHtml = setMetaContent(privacyHtml, 'property', 'og:title', privacy.ogTitle)
  privacyHtml = setMetaContent(privacyHtml, 'property', 'og:description', privacy.ogDescription)
  privacyHtml = replaceOnce(privacyHtml, /(<link rel="canonical" href=")[^"]*(")/, `$1${escapeHtml(privacy.canonical)}$2`, 'canonical')
  await write('privacy/index.html', fillRoot(privacyHtml, privacy.markup))

  const about = await render(context, '/about')
  let aboutHtml = setTitle(template, about.title)
  aboutHtml = setMetaContent(aboutHtml, 'name', 'description', about.description)
  aboutHtml = setMetaContent(aboutHtml, 'property', 'og:url', about.ogUrl)
  aboutHtml = setMetaContent(aboutHtml, 'property', 'og:title', about.ogTitle)
  aboutHtml = setMetaContent(aboutHtml, 'property', 'og:description', about.ogDescription)
  aboutHtml = replaceOnce(aboutHtml, /(<link rel="canonical" href=")[^"]*(")/, `$1${escapeHtml(about.canonical)}$2`, 'canonical')
  await write('about/index.html', fillRoot(aboutHtml, about.markup))

  const volunteer = await render(context, '/volunteer')
  let volunteerHtml = setTitle(template, volunteer.title)
  volunteerHtml = setMetaContent(volunteerHtml, 'name', 'description', volunteer.description)
  volunteerHtml = setMetaContent(volunteerHtml, 'property', 'og:url', volunteer.ogUrl)
  volunteerHtml = setMetaContent(volunteerHtml, 'property', 'og:title', volunteer.ogTitle)
  volunteerHtml = setMetaContent(volunteerHtml, 'property', 'og:description', volunteer.ogDescription)
  volunteerHtml = replaceOnce(volunteerHtml, /(<link rel="canonical" href=")[^"]*(")/, `$1${escapeHtml(volunteer.canonical)}$2`, 'canonical')
  await write('volunteer/index.html', fillRoot(volunteerHtml, volunteer.markup))

  const missing = await render(context, '/this-page-does-not-exist')
  let missingHtml = setTitle(template, 'Page not found | She Ships')
  missingHtml = replaceOnce(missingHtml, /\s*<link rel="canonical"[^>]*>/, '', 'canonical')
  missingHtml = setMetaContent(missingHtml, 'name', 'robots', 'noindex')
  await write('404.html', fillRoot(missingHtml, missing.markup))
} finally {
  await browser.close()
  await server.close()
}
