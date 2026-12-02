import React, { useState } from 'react'
import { DailyQuizCard } from '../components/DailyQuizCard'
import { getAllExamBlueprints } from '../data/syllabusBlueprint'
import type { ExamGroup, PracticeSubject } from '../contentData'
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
  onSelectExam,
  onQuickUrlSubmit,
  onStartExamMock,
  onNavigate,
  officialNotices
}) => {
  const [quickUrl, setQuickUrl] = useState('')
  const blueprints = getAllExamBlueprints()

  // Strictly Focused Non-Tech One-Day Exam Groups (No RRB JE / No State PSC clutter)
  const groups: { id: ExamGroup; labelHi: string; labelEn: string }[] = [
    { id: 'SSC', labelHi: 'SSC परीक्षाएँ (SSC Exams)', labelEn: 'SSC Exams' },
    { id: 'Railway', labelHi: 'रेलवे परीक्षाएँ (Railway Non-Tech)', labelEn: 'Railway Exams' },
    { id: 'Banking', labelHi: 'बैंकिंग परीक्षाएँ (Banking Exams)', labelEn: 'Banking Exams' },
    { id: 'Police', labelHi: 'पुलिस भर्ती (Police Exams)', labelEn: 'Police Exams' }
  ]

  const activeGroup: ExamGroup = groups.some(g => g.id === selectedExamGroup) ? selectedExamGroup : 'SSC'
  const groupExams = blueprints.filter(b => b.group === activeGroup)
  const activeBlueprint = blueprints.find(b => b.name === selectedExamName) || groupExams[0] || blueprints[0]

  // Filter out non-exam notices (IISER, Walk-in, District Tribal Member, College admissions)
  const filteredNotices = officialNotices
    .filter(n => {
      const t = String(n.headline || '').toLowerCase()
      if (/iiser|walkin|walk-in|tribal|non-official|iit|nit|iiit|university|college|semester|admission|school|b\.sc|b\.a\./.test(t)) {
        return false
      }
      return true
    })
    .slice(0, 6)

  function getNoticeBadge(headline: string) {
    const h = headline.toLowerCase()
    if (/result|merit list/.test(h)) return { label: hi ? 'रिजल्ट जारी (Result Out)' : 'Result Out', color: '#7c3aed' }
    if (/admit card|hall ticket|skill test/.test(h)) return { label: hi ? 'एडमिट कार्ड (Admit Card)' : 'Admit Card', color: '#d97706' }
    if (/answer key|omr/.test(h)) return { label: hi ? 'आंसर की (Answer Key)' : 'Answer Key', color: '#2563eb' }
    return { label: hi ? 'नई भर्ती (New Vacancy)' : 'New Vacancy', color: '#059669' }
  }

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (quickUrl.trim()) onQuickUrlSubmit(quickUrl.trim())
  }

  return (
    <div className="eg-container" style={{ paddingTop: 14, paddingBottom: 24 }}>
      {/* 1. Focused Target Exam Selector */}
      <section className="eg-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <strong style={{ fontSize: '0.92rem' }}>
            🎯 {hi ? `लक्ष्य परीक्षा (Target Exam): ${activeBlueprint.name}` : `Target Exam: ${activeBlueprint.name}`}
          </strong>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {hi ? 'चयनित परीक्षा के अनुसार सिलेबस, क्विज़ और स्कोर कैलकुलेटर सेट होंगे' : 'Syllabus, quizzes & score calculator adapt to your selected exam'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {groups.map(g => {
            const isSel = activeGroup === g.id
            const firstExam = blueprints.find(b => b.group === g.id)?.name || 'SSC CGL'
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectExam(g.id, firstExam)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: isSel ? 'var(--accent)' : 'var(--surface-alt)',
                  color: isSel ? '#fff' : 'var(--text)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {hi ? g.labelHi : g.labelEn}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {groupExams.map(ex => {
            const isSel = activeBlueprint.name === ex.name
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExam(activeGroup, ex.name)}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: isSel ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                  background: isSel ? 'rgba(37, 99, 235, 0.1)' : 'var(--surface)',
                  color: isSel ? 'var(--accent)' : 'var(--text)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {ex.name}
              </button>
            )
          })}
        </div>
      </section>

      {/* 2. Hero Score Calculator & Quick Actions */}
      <section className="eg-card" style={{ marginBottom: 16 }}>
        <span className="eg-badge accent">
          {hi ? '2026 परीक्षा तैयारी एवं स्कोर विश्लेषण (Exam Analysis)' : '2026 Exam Preparation & Score Analysis'}
        </span>
        <h1 style={{ fontSize: '1.4rem', margin: '8px 0 6px' }}>
          {hi
            ? `${activeBlueprint.name} 2026 पैटर्न मॉक टेस्ट, शिफ्ट-वार PYQ और त्वरित स्कोर कैलकुलेटर`
            : `${activeBlueprint.name} 2026 Pattern Mock Tests, Shift-wise PYQs & Instant Score Calculator`}
        </h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0 0 12px' }}>
          {hi
            ? 'अपनी आधिकारिक उत्तर कुंजी (Answer Key) URL या PDF से 2 सेकंड में सटीक नेगेटिव मार्किंग सहित स्कोर और सेक्शन-वार विश्लेषण देखें।'
            : 'Calculate exact negative-marked section scores and accuracy from your response-sheet URL or PDF in 2 seconds.'}
        </p>

        <form onSubmit={handleQuickSubmit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            type="text"
            value={quickUrl}
            onChange={e => setQuickUrl(e.target.value)}
            placeholder={hi ? 'आधिकारिक Answer Key URL यहाँ पेस्ट करें...' : 'Paste official Answer Key URL...'}
            style={{ flex: '1 1 260px', padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.85rem' }}
          />
          <button type="submit" className="eg-btn-primary">
            {hi ? 'स्कोर जाँचें (Check Score) →' : 'Check Score Now →'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('score')}
            style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
          >
            {hi ? 'PDF अपलोड करें (Upload PDF)' : 'Upload PDF'}
          </button>
        </form>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          <div onClick={() => onNavigate('score')} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', cursor: 'pointer' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)' }}>URL + PDF + MANUAL</div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', margin: '3px 0' }}>{hi ? 'आंसर-की स्कोर कैलकुलेटर' : 'Answer-Key Score Calculator'}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{hi ? 'सटीक अंक, नेगेटिव मार्किंग व सेक्शन विश्लेषण' : 'Exact marks, negative marking & section breakdown'}</div>
          </div>

          <div onClick={() => onStartExamMock()} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', cursor: 'pointer' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)' }}>CBT EXAM PATTERN</div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', margin: '3px 0' }}>{hi ? `${activeBlueprint.name} 2026 मॉक टेस्ट` : `${activeBlueprint.name} 2026 Pattern Mocks`}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{hi ? 'नवीनतम आधिकारिक सिलेबस पर आधारित लाइव टाइमर टेस्ट' : 'Full CBT timer tests per latest official syllabus'}</div>
          </div>

          <div onClick={() => onNavigate('papers')} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', cursor: 'pointer' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)' }}>EXAMGATI VERIFIED ARCHIVE</div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', margin: '3px 0' }}>{hi ? 'शिफ्ट-वार पिछले वर्ष के पेपर (PYQ)' : 'Original Shift-wise PYQ Papers'}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{hi ? '100% प्रश्नों व चरणबद्ध हल सहित असली शिफ्ट पेपर' : 'Authentic past-year shift papers with solutions'}</div>
          </div>

          <div onClick={() => onNavigate('current')} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', cursor: 'pointer' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent)' }}>DATE-WISE EXAM CAPSULE</div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', margin: '3px 0' }}>{hi ? `${activeBlueprint.name} करंट अफेयर्स` : `${activeBlueprint.name} Current Affairs`}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{hi ? 'स्थान, राज्य, मंत्री व मुख्य तथ्यों सहित दैनिक कैप्सूल' : 'Exam-syllabus filtered daily exam-capsule points'}</div>
          </div>
        </div>
      </section>

      {/* 3. Systematic 2-Tab Daily Quiz */}
      <DailyQuizCard hi={hi} selectedExamName={activeBlueprint.name} onOpenMock={() => onStartExamMock()} />

      {/* 4. Official Exam Pattern & Clean Topic Badges */}
      <section className="eg-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div>
            <span className="eg-badge accent">{hi ? '2026 आधिकारिक परीक्षा पैटर्न (Exam Pattern)' : '2026 Official Exam Pattern'}</span>
            <h2 style={{ margin: '6px 0 2px', fontSize: '1.15rem' }}>
              {hi ? `${activeBlueprint.name} — विषय भार एवं सिलेबस (Syllabus)` : `${activeBlueprint.name} — Subject Weightage & Syllabus`}
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {hi
                ? `कुल प्रश्न: ${activeBlueprint.totalQuestions} · समय: ${activeBlueprint.durationMinutes} मिनट · मार्किंग: +${activeBlueprint.positiveMark} / -${activeBlueprint.negativeMark}`
                : `Total Questions: ${activeBlueprint.totalQuestions} · Duration: ${activeBlueprint.durationMinutes} min · Marking: +${activeBlueprint.positiveMark} / -${activeBlueprint.negativeMark}`}
            </div>
          </div>
          <button type="button" className="eg-btn-primary" onClick={() => onStartExamMock()}>
            {hi ? `${activeBlueprint.name} मॉक शुरू करें` : `Start ${activeBlueprint.name} Mock`}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
          {activeBlueprint.subjects.map(sub => (
            <div key={sub.key} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.9rem' }}>{hi ? sub.nameHi : sub.nameEn}</strong>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--accent)' }}>{sub.weightage}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {(hi ? sub.topicsHi : sub.topicsEn).map((topic, ti) => (
                    <span
                      key={ti}
                      style={{
                        display: 'inline-block',
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        lineHeight: 1.35
                      }}
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartExamMock(sub.key as PracticeSubject)}
                style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', padding: 0 }}
              >
                {hi ? 'विषय अभ्यास करें (Practice) →' : 'Practice Subject →'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Clean Govt Recruitment Alerts with Distinct Status Badges */}
      <section className="eg-card">
        <span className="eg-badge accent">{hi ? '2026 सरकारी भर्ती अलर्ट (Recruitment Alerts)' : '2026 Govt Recruitment Alerts'}</span>
        <h2 style={{ margin: '6px 0 12px', fontSize: '1.15rem' }}>
          {hi ? 'नवीनतम सरकारी भर्तियाँ, एडमिट कार्ड एवं रिजल्ट' : 'Latest Govt Vacancies, Admit Cards & Results'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 10 }}>
          {filteredNotices.map((n, idx) => {
            const badge = getNoticeBadge(n.headline)
            return (
              <div key={idx} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-alt)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 6, background: badge.color, color: '#fff', fontSize: '0.7rem', fontWeight: 800, marginBottom: 6 }}>
                    {badge.label}
                  </span>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', lineHeight: 1.4 }}>{n.headline}</div>
                </div>
                <a
                  href={n.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}
                >
                  {hi ? 'आधिकारिक सूचना देखें (Official Notice) ↗' : 'View Official Notice ↗'}
                </a>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
