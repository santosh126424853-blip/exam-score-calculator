import React, { useEffect, useMemo, useState } from 'react'
import { ONE_LINERS } from '../contentData'
import type { CurrentAffairItem } from '../types'

interface CurrentAffairsPageProps {
  hi: boolean
}

export const CurrentAffairsPage: React.FC<CurrentAffairsPageProps> = ({ hi }) => {
  const [tab, setTab] = useState<'daily' | 'oneliners' | 'book'>('daily')
  const [items, setItems] = useState<CurrentAffairItem[]>([])
  const [months, setMonths] = useState<string[]>([])
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7))
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    const query = tab === 'book' && selectedMonth ? `?month=${encodeURIComponent(selectedMonth)}` : ''
    fetch(`/api/current-affairs${query}`)
      .then(r => r.json())
      .then((data: { items?: CurrentAffairItem[]; months?: string[] }) => {
        if (!active) return
        setItems(Array.isArray(data.items) ? data.items : [])
        if (Array.isArray(data.months) && data.months.length) {
          setMonths(data.months)
        }
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [tab, selectedMonth])

  const combinedOneLiners = useMemo(() => {
    const q = search.trim().toLowerCase()
    const autoLines = items.map(it => ({
      id: it.id,
      category: it.category || 'National',
      text: hi ? (it.oneLinerHi || it.title) : (it.oneLinerEn || it.title),
      answer: it.summary || ''
    }))
    const staticLines = ONE_LINERS.map(o => ({
      id: o.id,
      category: o.subject,
      text: hi ? o.questionHi : o.questionEn,
      answer: hi ? o.answerHi : o.answerEn
    }))
    const all = [...autoLines, ...staticLines]
    if (!q) return all
    return all.filter(x => x.text.toLowerCase().includes(q) || x.answer.toLowerCase().includes(q))
  }, [items, search, hi])

  const availableMonths = months.length ? months : [new Date().toISOString().slice(0, 7)]

  return (
    <div className="eg-container">
      <div className="eg-card no-print" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div>
            <span className="eg-badge auto" style={{ marginBottom: 6 }}>
              {hi ? 'ऑटो डेली अपडेट व मंथली ई-बुक' : 'Auto Daily Feed & Monthly eBook'}
            </span>
            <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
              {hi ? 'डेली करंट अफेयर्स, वन-लाइनर और मंथली बुक' : 'Daily Current Affairs, One-Liners & Monthly Book'}
            </h2>
          </div>

          <div className="eg-tabs" style={{ marginBottom: 0 }}>
            <button type="button" className={`eg-tab ${tab === 'daily' ? 'active' : ''}`} onClick={() => setTab('daily')}>
              {hi ? 'डेली अपडेट्स' : 'Daily Updates'}
            </button>
            <button type="button" className={`eg-tab ${tab === 'oneliners' ? 'active' : ''}`} onClick={() => setTab('oneliners')}>
              {hi ? 'वन-लाइनर नोट्स' : 'One-Liners'}
            </button>
            <button type="button" className={`eg-tab ${tab === 'book' ? 'active' : ''}`} onClick={() => setTab('book')}>
              {hi ? 'मंथली बुक (PDF)' : 'Monthly Book (PDF)'}
            </button>
          </div>
        </div>

        {tab === 'oneliners' && (
          <input
            className="eg-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={hi ? 'वन-लाइनर खोजें...' : 'Search one-liners...'}
          />
        )}

        {tab === 'book' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <select className="eg-select" style={{ maxWidth: 200 }} value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}>
              {availableMonths.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <button type="button" className="eg-btn-accent" onClick={() => window.print()}>
              {hi ? 'मंथली बुक डाउनलोड / प्रिंट करें (PDF)' : 'Download / Print Monthly Book (PDF)'}
            </button>
          </div>
        )}
      </div>

      {tab === 'daily' && (
        <div className="eg-grid-2">
          {loading ? (
            <div className="eg-card">{hi ? 'अपडेट्स लोड हो रहे हैं...' : 'Loading daily updates...'}</div>
          ) : items.length === 0 ? (
            <div className="eg-card">
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {hi ? 'डेली ऑटो-फीड सिंक हो रहा है। तब तक वन-लाइनर टैब में महत्वपूर्ण प्रश्न पढ़ें।' : 'Daily auto-feed is syncing. Explore curated revision points in the One-Liners tab.'}
              </p>
            </div>
          ) : (
            items.map(item => (
              <article key={item.id} className="eg-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span className="eg-badge">{item.category || 'Current Affairs'}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.source}</span>
                </div>
                <h3 style={{ margin: '0 0 8px', fontSize: '1.02rem', lineHeight: 1.45 }}>{item.title}</h3>
                {item.summary && (
                  <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {item.summary}
                  </p>
                )}
                <a href={item.url} target="_blank" rel="noreferrer" style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--primary)' }}>
                  {hi ? 'मूल स्रोत पढ़ें ↗' : 'Read Source ↗'}
                </a>
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'oneliners' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {combinedOneLiners.map((line, i) => (
            <div key={line.id} className="eg-card" style={{ padding: 16 }}>
              <span className="eg-badge" style={{ marginBottom: 6 }}>{line.category}</span>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{i + 1}. {line.text}</div>
              {line.answer && <div style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.92rem' }}>→ {line.answer}</div>}
            </div>
          ))}
        </div>
      )}

      {tab === 'book' && (
        <div className="eg-card">
          <div style={{ borderBottom: '2px solid var(--border)', paddingBottom: 14, marginBottom: 18 }}>
            <span className="eg-badge accent">ExamGati Monthly Edition · {selectedMonth}</span>
            <h2 style={{ margin: '8px 0 4px' }}>
              {hi ? `करंट अफेयर्स मासिक संकलन (${selectedMonth})` : `Monthly Current Affairs Compendium (${selectedMonth})`}
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              {hi ? 'कुल संकलित समाचार और वन-लाइनर:' : 'Total Auto-Compiled Updates & One-Liners:'} {combinedOneLiners.length}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {combinedOneLiners.map((entry, idx) => (
              <div key={entry.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  {idx + 1}. [{entry.category}] {entry.text}
                </div>
                {entry.answer && (
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {entry.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
