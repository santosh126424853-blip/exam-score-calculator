const CA_FEEDS = [
  { name: 'PIB India (English)', lang: 'EN', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3' },
  { name: 'PIB India (Hindi)', lang: 'HI', url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=2&Regid=3' },
  { name: 'RBI Press Releases', lang: 'EN', url: 'https://www.rbi.org.in/pressreleases_rss.xml' },
  { name: 'PIB & Govt News (India)', lang: 'EN', url: 'https://news.google.com/rss/search?q=PIB+OR+RBI+OR+%22Government+of+India%22+scheme&hl=en-IN&gl=IN&ceid=IN:en' },
  { name: 'राष्ट्रीय करंट अफेयर्स (हिन्दी)', lang: 'HI', url: 'https://news.google.com/rss/search?q=%E0%A4%AD%E0%A4%BE%E0%A4%B0%E0%A4%A4+%E0%A4%B8%E0%A4%B0%E0%A4%95%E0%A4%BE%E0%A4%B0+%E0%A4%AF%E0%A5%8B%E0%A4%9C%E0%A4%A8%E0%A4%BE+OR+RBI+OR+ISRO&hl=hi&gl=IN&ceid=IN:hi' }
]

const JOB_FEEDS = [
  { examName: 'Railway RRB', url: 'https://news.google.com/rss/search?q=RRB+recruitment+OR+notification+OR+%22admit+card%22+OR+%22answer+key%22&hl=en-IN&gl=IN&ceid=IN:en' },
  { examName: 'SSC Exams', url: 'https://news.google.com/rss/search?q=SSC+CGL+OR+CHSL+OR+GD+notification+OR+%22admit+card%22+OR+%22answer+key%22&hl=en-IN&gl=IN&ceid=IN:en' },
  { examName: 'Banking IBPS/SBI', url: 'https://news.google.com/rss/search?q=IBPS+OR+SBI+recruitment+notification+OR+result&hl=en-IN&gl=IN&ceid=IN:en' },
  { examName: 'MP & State Exams', url: 'https://news.google.com/rss/search?q=MPESB+OR+MPPSC+OR+Police+recruitment+notification+2026&hl=en-IN&gl=IN&ceid=IN:en' }
]

const OFFICIAL_EXAM_PORTALS = [
  { examName: 'SSC CGL', url: 'https://ssc.gov.in/' },
  { examName: 'RRB NTPC', url: 'https://www.rrbcdg.gov.in/' },
  { examName: 'IBPS PO', url: 'https://www.ibps.in/' },
  { examName: 'Police Constable', url: 'https://esb.mp.gov.in/' }
]

const stripTags = v => String(v || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function decodeXml(v) {
  return String(v || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
}

function tagText(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  return m ? stripTags(decodeXml(m[1])) : ''
}

function extractItems(xml) {
  const entries = [...xml.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi)].map(m => m[0])
  return entries.map(block => {
    const title = tagText(block, 'title')
    const summary = tagText(block, 'description') || tagText(block, 'summary') || tagText(block, 'content')
    let link = tagText(block, 'link')
    if (!link) {
      const lm = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i)
      if (lm) link = decodeXml(lm[1])
    }
    const date = tagText(block, 'pubDate') || tagText(block, 'published') || tagText(block, 'updated')
    return { title: title.slice(0, 500), summary: summary.slice(0, 900), link, date }
  }).filter(i => i.title && i.link)
}

function classify(title, summary) {
  const text = `${title} ${summary}`.toLowerCase()
  const groups = [
    ['National & Policy', /scheme|yojana|policy|cabinet|government|ministry|parliament|bill|act|भारत सरकार|योजना|नीति|मंत्रिमंडल|मंत्रालय|संसद/],
    ['Economy & Banking', /rbi|reserve bank|repo rate|monetary|gdp|inflation|budget|banking|आरबीआई|रिजर्व बैंक|रेपो दर|अर्थव्यवस्था|बजट|बैंकिंग/],
    ['Science & Space', /isro|space|satellite|launch|mission|quantum|semiconductor|science|अंतरिक्ष|उपग्रह|प्रक्षेपण|मिशन|विज्ञान/],
    ['Defence', /defence|defense|military|missile|navy|air force|army|रक्षा|सैन्य अभ्यास|मिसाइल|नौसेना|वायुसेना|थलसेना/],
    ['Awards & Appointments', /award|honour|appointed|appointment|chairperson|governor|nobel|पुरस्कार|सम्मान|नियुक्त|अध्यक्ष|राज्यपाल/],
    ['Reports & Index', /index|ranking|ranked|report|survey|census|सूचकांक|रैंकिंग|रिपोर्ट|सर्वेक्षण/],
    ['Sports', /olympic|paralympic|world cup|championship|tournament|medal|खेल|ओलंपिक|विश्व कप|चैंपियनशिप|पदक/],
    ['International', /united nations|who|unesco|imf|world bank|treaty|summit|bilateral|संयुक्त राष्ट्र|यूनेस्को|शिखर सम्मेलन/]
  ]
  const matched = groups.filter(([, rx]) => rx.test(text)).map(([name]) => name)
  return { category: matched[0] || 'National & Policy', score: Math.max(1, matched.length) }
}

function buildAutoOneLiner(title, summary, category) {
  const cleanTitle = title.replace(/\s+/g, ' ').trim()
  const firstSentence = (summary.split(/[।.]/)[0] || cleanTitle).trim()
  return `[${category}] ${cleanTitle}${firstSentence && firstSentence !== cleanTitle ? ' — ' + firstSentence.slice(0, 180) : ''}.`
}

function validHttpsUrl(raw) {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' ? u.toString() : null
  } catch { return null }
}

async function syncOneFeed(feed, env) {
  const now = new Date().toISOString()
  let fetched = 0, accepted = 0
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*'
      },
      signal: AbortSignal.timeout(12000)
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const items = extractItems(await res.text()).slice(0, 40)
    fetched = items.length

    for (const item of items) {
      const url = validHttpsUrl(item.link)
      if (!url) continue
      const parsedDate = item.date ? new Date(item.date) : new Date()
      const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate
      const { category, score } = classify(item.title, item.summary)
      const monthKey = safeDate.toISOString().slice(0, 7)
      const oneLiner = buildAutoOneLiner(item.title, item.summary, category)

      const result = await env.DB.prepare(`
        INSERT OR IGNORE INTO current_affairs
        (id, title, summary, url, source, published_at, category, relevance_score, status, one_liner_hi, one_liner_en, month_key, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?)
      `).bind(
        crypto.randomUUID(), item.title, item.summary.slice(0, 650), url, feed.name,
        safeDate.toISOString(), category, score,
        feed.lang === 'HI' ? oneLiner : null,
        oneLiner,
        monthKey, now, now
      ).run()

      if (Number(result.meta?.changes || 0) > 0) accepted++
    }
    await env.DB.prepare('INSERT INTO feed_sync_log (id, source, fetched_count, accepted_count, status, message, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), feed.name, fetched, accepted, 'success', 'Synced successfully', now).run()
  } catch (err) {
    await env.DB.prepare('INSERT INTO feed_sync_log (id, source, fetched_count, accepted_count, status, message, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), feed.name, fetched, accepted, 'error', String(err?.message || 'Sync error').slice(0, 300), now).run()
  }
}

async function syncJobNotifications(env) {
  const now = new Date().toISOString()
  for (const jf of JOB_FEEDS) {
    try {
      const res = await fetch(jf.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36' },
        signal: AbortSignal.timeout(12000)
      })
      if (!res.ok) continue
      const items = extractItems(await res.text()).slice(0, 8)
      for (const item of items) {
        const url = validHttpsUrl(item.link)
        if (!url) continue
        const exists = await env.DB.prepare('SELECT id FROM official_feed_log WHERE headline = ? LIMIT 1').bind(item.title.slice(0, 220)).first().catch(() => null)
        if (exists) continue
        const parsedDate = item.date ? new Date(item.date) : new Date()
        const pubIso = Number.isNaN(parsedDate.getTime()) ? now : parsedDate.toISOString()
        await env.DB.prepare('INSERT INTO official_feed_log (id, exam_name, portal_url, headline, published_at) VALUES (?, ?, ?, ?, ?)')
          .bind(crypto.randomUUID(), jf.examName, url, item.title.slice(0, 220), pubIso).run().catch(() => {})
      }
    } catch {}
  }

  for (const portal of OFFICIAL_EXAM_PORTALS) {
    try {
      const res = await fetch(portal.url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(10000) })
      if (!res.ok) continue
      const html = await res.text()
      const headlineMatch = html.match(/<(?:a|li|h3|h4)[^>]*>([^<]{18,160}(?:syllabus|notification|notice|exam|calendar|भर्ती|पाठ्यक्रम|परीक्षा)[^<]{0,80})<\//i)
      if (headlineMatch) {
        const headline = stripTags(decodeXml(headlineMatch[1])).slice(0, 220)
        const exists = await env.DB.prepare('SELECT id FROM official_feed_log WHERE headline = ? LIMIT 1').bind(headline).first().catch(() => null)
        if (!exists) {
          await env.DB.prepare('INSERT INTO official_feed_log (id, exam_name, portal_url, headline, published_at) VALUES (?, ?, ?, ?, ?)')
            .bind(crypto.randomUUID(), portal.examName, portal.url, headline, now).run().catch(() => {})
        }
      }
    } catch {}
  }
}

async function runSync(env) {
  if (!env.DB) throw new Error('Bind D1 database as DB.')
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(new Date().toISOString()).run().catch(() => {})
  for (const feed of CA_FEEDS) await syncOneFeed(feed, env)
  await syncJobNotifications(env)
}

export default {
  async scheduled(_event, env, ctx) { ctx.waitUntil(runSync(env)) },
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/sync-now') {
      await runSync(env)
      const count = await env.DB.prepare("SELECT COUNT(*) AS total FROM current_affairs WHERE status='published'").first().catch(() => ({ total: 0 }))
      const jobsCount = await env.DB.prepare("SELECT COUNT(*) AS total FROM official_feed_log").first().catch(() => ({ total: 0 }))
      return Response.json({ ok: true, publishedCurrentAffairs: count?.total || 0, jobAlertsTotal: jobsCount?.total || 0, syncedAt: new Date().toISOString() })
    }
    return Response.json({ ok: true, service: 'ExamGati Auto-Sync Worker' })
  }
}
