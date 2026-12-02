import React, { useState } from 'react'
import { DailyQuizCard } from '../components/DailyQuizCard'
import { EXAM_GROUPS, STATE_EXAMS, STATES, type ExamGroup, type PracticeSubject } from '../contentData'
import { getExamBlueprint } from '../syllabusData'
import type { OfficialNotice, Page } from '../types'

interface HomePageProps {
  hi: boolean
  selectedExamGroup: ExamGroup
  selectedExamName: string
  selectedState: string
  onSelectExam: (group: ExamGroup, examName: string) => void
  onSelectState: (state: string) => void
  onQuickUrlSubmit: (url: string) => void
  onStartExamMock: (subject?: PracticeSubject) => void
  onNavigate: (page: Page) => void
  officialNotices: OfficialNotice[]
}

export const HomePage: React.FC<HomePageProps> = ({
  hi,
  selectedExamGroup,
  selectedExamName,
  selectedState,
  onSelectExam,
  onSelectState,
  onQuickUrlSubmit,
  onStartExamMock,
  onNavigate,
  officialNotices
}) => {
  const [quickUrl, setQuickUrl] = useState('')
  const blueprint = getExamBlueprint(selectedExamName, selectedExamGroup)
  const activeGroupObj = EXAM_GROUPS.find(g => g.id === selectedExamGroup) || EXAM_GROUPS[0]
  const examOptions = selectedExamGroup === 'State' ? (STATE_EXAMS[selectedState] || ['State PSC']) : activeGroupObj.exams

  const filteredNotices = officialNotices.filter(n => {
    const t = String(n.headline || '').toLowerCase()
    if (/iit|nit|iiit|university|college|semester|admission|school|b\.sc|b\.a\./.test(t)) return false
    return true
  })

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (quickUrl.trim()) onQuickUrlSubmit(quickUrl.trim())
    else onNavigate('score')
  }

  return (
    <div className="eg-container">
      {/* SINGLE CLEAN TARGET EXAM BAR */}
      <section className="eg-card" style={{ marginBottom: 18, padding: '14px 16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
          <strong style={{ fontSize: '0.94rem', color: 'var(--primary)' }}>
            {hi ? `🎯 चुनी गई परीक्षा: ${selectedExamName}` : `🎯 Target Exam: ${selectedExamName}`}
          </strong>
          {selectedExamGroup === 'State' && (
            <select
              value={selectedState}
              onChange={e => {
                const st = e.target.value
                onSelectState(st)
                onSelectExam('State', STATE_EXAMS[st]?.[0] || 'State PSC')
              }}
              style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontWeight: 600 }}
            >
              {STATES.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {EXAM_GROUPS.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => onSelectExam(g.id, g.id === 'State' ? (STATE_EXAMS[selectedState]?.[0] || 'State PSC') : (g.exams[0] || selectedExamName))}
              style={{
                padding: '6px 12px', borderRadius: 999, fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                border: selectedExamGroup === g.id ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                background: selectedExamGroup === g.id ? 'var(--primary)' : 'var(--surface-alt)',
                color: selectedExamGroup === g.id ? '#fff' : 'var(--text)'
              }}
            >
              {hi ? g.titleHi : g.titleEn}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {examOptions.map(ex => (
            <button
              key={ex}
              type="button"
              onClick={() => onSelectExam(selectedExamGroup, ex)}
              style={{
                padding: '5px 11px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
                border: selectedExamName === ex ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                background: selectedExamName === ex ? 'rgba(249, 115, 22, 0.12)' : 'transparent',
                color: selectedExamName === ex ? 'var(--accent)' : 'var(--text-muted)'
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      </section>

      {/* HERO + SAMPLE SCORECARD */}
      <section className="eg-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: '1 1 300px' }}>
            <span className="eg-badge accent" style={{ marginBottom: 8 }}>
              {hi ? '2026 परीक्षा तैयारी एवं स्कोर विश्लेषण' : '2026 Exam Preparation & Score Analysis'}
            </span>
            <h1 style={{ margin: '0 0 8px', fontSize: '1.45rem', lineHeight: 1.3 }}>
              {hi
                ? `${selectedExamName} के नवीनतम पैटर्न पर मॉक टेस्ट, PYQ और तुरंत Answer Key स्कोर`
                : `${selectedExamName} 2026 Pattern Mock Tests, Shift-wise PYQs & Instant Score Calculator`}
            </h1>
            <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              {hi
                ? 'आपकी Answer Key URL या PDF से नेगेटिव मार्किंग सहित सेक्शन-वार नंबर और एक्यूरेसी तुरंत निकालें। (अपलोड की गई PDF सर्वर पर सेव नहीं होती।)'
                : 'Calculate exact negative-marked section scores and accuracy from your response-sheet URL or PDF in 2 seconds. (Uploaded PDFs are never permanently stored.)'}
            </p>
            <form onSubmit={handleQuickSubmit} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <input
                type="url"
                value={quickUrl}
                onChange={e => setQuickUrl(e.target.value)}
                placeholder={hi ? 'DigiAlm / SSC / RRB Answer Key URL पेस्ट करें...' : 'Paste official Answer Key URL...'}
                style={{ flex: '1 1 220px', padding: '9px 12px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)' }}
              />
              <button type="submit" className="eg-btn-primary">
                {hi ? 'तुरंत स्कोर देखें →' : 'Check Score Now →'}
              </button>
              <button type="button" className="eg-icon-btn" style={{ width: 'auto', padding: '9px 14px', fontWeight: 700 }} onClick={() => onNavigate('score')}>
                {hi ? 'PDF अपलोड करें' : 'Upload PDF'}
              </button>
            </form>
          </div>

          <div style={{ flex: '1 1 260px', padding: 14, borderRadius: 12, background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>
              {hi ? `उदाहरण स्कोरकार्ड · ${selectedExamName}` : `SAMPLE SCORECARD · ${selectedExamName}`}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <div><div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Net Score</div><strong style={{ fontSize: '1.22rem', color: '#10b981' }}>142.5 / 200</strong></div>
              <div><div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Accuracy</div><strong style={{ fontSize: '1.08rem' }}>84.2%</strong></div>
              <div><div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Correct / Wrong</div><strong style={{ fontSize: '0.92rem' }}>76 ✔ · 14 ✘</strong></div>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', borderTop: '1px dashed var(--border)', paddingTop: 6 }}>
              Maths: 41.5/50 · Reasoning: 44.0/50 · GK/CA: 31.0/50 · Eng: 26.0/50
            </div>
          </div>
        </div>
      </section>

      {/* 4 CLEAN FEATURE CARDS (NO ROBOTIC LABELS) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="eg-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('score')}>
          <span className="eg-badge accent">URL + PDF + Manual</span>
          <h3 style={{ margin: '8px 0 4px', fontSize: '1.02rem' }}>{hi ? 'आंसर-की स्कोर कैलकुलेटर' : 'Answer-Key Score Calculator'}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {hi ? 'सही, गलत, नेगेटिव मार्किंग और सेक्शन-वार विश्लेषण' : 'Exact marks, negative marking & section breakdown'}
          </p>
        </div>

        <div className="eg-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('tests')}>
          <span className="eg-badge">{hi ? '10-प्रश्न फ्री ट्रायल' : '10-Q Free Trial'}</span>
          <h3 style={{ margin: '8px 0 4px', fontSize: '1.02rem' }}>{hi ? `${selectedExamName} 2026 पैटर्न मॉक` : `${selectedExamName} 2026 Pattern Mocks`}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {hi ? 'नवीनतम आधिकारिक सिलेबस के अनुसार CBT टाइमर टेस्ट' : 'Full CBT timer tests per latest official syllabus'}
          </p>
        </div>

        <div className="eg-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('papers')}>
          <span className="eg-badge">2018–2025 Archive</span>
          <h3 style={{ margin: '8px 0 4px', fontSize: '1.02rem' }}>{hi ? 'असली शिफ्ट-वार PYQ पेपर्स' : 'Original Shift-wise PYQ Papers'}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {hi ? 'पिछले वर्षों के वास्तविक प्रश्न पत्र हल और व्याख्या सहित' : 'Authentic past-year shift papers with solutions'}
          </p>
        </div>

        <div className="eg-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('current')}>
          <span className="eg-badge">{hi ? 'डेली + मंथली PDF' : 'Daily + Monthly PDF'}</span>
          <h3 style={{ margin: '8px 0 4px', fontSize: '1.02rem' }}>{hi ? `${selectedExamName} करंट अफेयर्स` : `${selectedExamName} Current Affairs`}</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {hi ? 'परीक्षा के सिलेबस के अनुसार दैनिक समाचार व मासिक बुक' : 'Exam-syllabus filtered daily news & monthly book'}
          </p>
        </div>
      </div>

      {/* EXAM-SPECIFIC DAILY QUIZ (CURRENT AFFAIRS + SUBJECT TABS) */}
      <DailyQuizCard hi={hi} examGroup={selectedExamGroup} examName={selectedExamName} onUnlockFullMocks={() => onNavigate('tests')} />

      {/* SELECTED EXAM OFFICIAL 2026 PATTERN & WEIGHTAGE */}
      <section className="eg-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div>
            <span className="eg-badge accent" style={{ marginBottom: 4 }}>{hi ? '2026 आधिकारिक परीक्षा पैटर्न' : '2026 Official Exam Pattern'}</span>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              {selectedExamName} — {hi ? 'विषय-वार वेटेज और सिलेबस' : 'Subject Weightage & Syllabus'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            
            <button type="button" className="eg-btn-primary" onClick={() => onStartExamMock()}>
              {hi ? `${selectedExamName} मॉक शुरू करें` : `Start ${selectedExamName} Mock`}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 14, fontSize: '0.88rem', fontWeight: 700 }}>
          <span>{hi ? `कुल प्रश्न: ${blueprint.totalQuestions}` : `Total Questions: ${blueprint.totalQuestions}`}</span>
          <span>• {hi ? `समय: ${blueprint.durationMinutes} min` : `Duration: ${blueprint.durationMinutes} min`}</span>
          <span>• {hi ? `मार्किंग: +${blueprint.positiveMarks} / -${blueprint.negativeMarks}` : `Marking: +${blueprint.positiveMarks} / -${blueprint.negativeMarks}`}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          {blueprint.sections.map(sec => (
            <div key={sec.subject} style={{ padding: 12, borderRadius: 12, background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginBottom: 4 }}>
                <span>{hi ? sec.subject : sec.subject}</span>
                <span style={{ color: 'var(--primary)' }}>{sec.weightage}%</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {hi ? sec.topicsHi : sec.topicsEn}
              </p>
              <button type="button" className="eg-icon-btn" style={{ width: '100%', padding: '6px 10px', fontSize: '0.8rem', fontWeight: 700 }} onClick={() => onStartExamMock()}>
                {hi ? 'टॉपिक प्रैक्टिस करें →' : 'Practice Subject →'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CLEAN GOVT JOB ALERTS */}
      <section className="eg-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <span className="eg-badge accent" style={{ marginBottom: 4 }}>{hi ? '2026 सरकारी भर्ती अलर्ट्स' : '2026 Govt Recruitment Alerts'}</span>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              {hi ? 'नवीनतम सरकारी नौकरी, एडमिट कार्ड और रिजल्ट' : 'Latest Govt Vacancies, Admit Cards & Results'}
            </h2>
          </div>
        </div>
        {filteredNotices.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {hi ? 'नवीनतम सरकारी भर्ती अधिसूचनाएँ अपडेट की जा रही हैं...' : 'Refreshing latest government recruitment notifications...'}
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {filteredNotices.slice(0, 6).map(n => (
              <a key={n.id} href={n.portalUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none', color: 'inherit', padding: 12, borderRadius: 12, background: 'var(--surface-alt)', border: '1px solid var(--border)', display: 'block' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 4 }}>{n.examName}</div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>{n.headline}</div>
                <span style={{ fontSize: '0.78rem', color: 'var(--accent)', fontWeight: 700 }}>{hi ? 'नोटिफिकेशन देखें ↗' : 'View Official Notice ↗'}</span>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
