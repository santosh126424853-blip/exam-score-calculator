import React, { useEffect, useMemo, useState } from 'react'
import {
  PRACTICE_QUESTIONS,
  SUBJECTS,
  type Difficulty,
  type ExamGroup,
  type PracticeQuestion,
  type PracticeSubject
} from '../contentData'
import { getExamBlueprint } from '../syllabusData'
import type { ApprovedBankQuestion, AuthUser } from '../types'

interface MockTestPageProps {
  hi: boolean
  authUser: AuthUser | null
  selectedExamGroup: ExamGroup
  selectedExamName: string
  initialSubject?: PracticeSubject | 'All'
  externalMock?: { title: string; questions: PracticeQuestion[] } | null
  onClearExternalMock: () => void
  onTestSaved?: () => void
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60).toString().padStart(2, '0')
  const s = (sec % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export const MockTestPage: React.FC<MockTestPageProps> = ({
  hi,
  authUser,
  selectedExamGroup,
  selectedExamName,
  initialSubject = 'All',
  externalMock,
  onClearExternalMock,
  onTestSaved
}) => {
  const blueprint = getExamBlueprint(selectedExamName, selectedExamGroup)
  const [subject, setSubject] = useState<PracticeSubject | 'All'>(initialSubject)
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All')
  const [count, setCount] = useState(15)
  const [bankQuestions, setBankQuestions] = useState<ApprovedBankQuestion[]>([])

  const [activeTitle, setActiveTitle] = useState('')
  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [marked, setMarked] = useState<string[]>([])
  const [idx, setIdx] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(900)
  const [running, setRunning] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => { setSubject(initialSubject) }, [initialSubject])

  useEffect(() => {
    if (externalMock && externalMock.questions.length > 0) {
      launchQuestions(externalMock.title, externalMock.questions, Math.max(15, externalMock.questions.length))
      onClearExternalMock()
    }
  }, [externalMock])

  useEffect(() => {
    let active = true
    fetch(`/api/question-bank?exam=${encodeURIComponent(selectedExamName)}`, { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : { questions: [] }))
      .then((data: { questions?: ApprovedBankQuestion[] }) => {
        if (active && Array.isArray(data.questions)) setBankQuestions(data.questions)
      })
      .catch(() => {})
    return () => { active = false }
  }, [selectedExamName])

  useEffect(() => {
    if (!running || submitted) return
    const timer = window.setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          finishTest()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, submitted])

  function launchQuestions(title: string, list: PracticeQuestion[], mins: number) {
    setActiveTitle(title)
    setQuestions(list)
    setAnswers({})
    setMarked([])
    setIdx(0)
    setSecondsLeft(mins * 60)
    setRunning(true)
    setSubmitted(false)
  }

  function startGeneratedTest(mode: 'mock' | 'practice', overrideSubject?: PracticeSubject) {
    const activeSub = overrideSubject || subject
    const mappedBank: PracticeQuestion[] = bankQuestions.map(q => ({
      id: `bank-${q.id}`,
      groups: [selectedExamGroup],
      subject: q.subject || 'General Knowledge',
      topic: q.topic || selectedExamName,
      difficulty: q.difficulty || 'Medium',
      questionHi: q.questionHi || q.questionText,
      questionEn: q.questionEn || q.questionText,
      optionsHi: q.optionsHi,
      optionsEn: q.optionsEn,
      correct: (['A', 'B', 'C', 'D'].includes(q.correctAnswer) ? q.correctAnswer : 'A') as 'A' | 'B' | 'C' | 'D',
      explanationHi: q.explanationHi || '',
      explanationEn: q.explanationEn || '',
      sourceType: 'original-practice'
    }))

    const pool = [...mappedBank, ...PRACTICE_QUESTIONS].filter(q => {
      const subOk = activeSub === 'All' || q.subject === activeSub
      const diffOk = difficulty === 'All' || q.difficulty === difficulty
      return subOk && diffOk
    })

    const finalPool = pool.length ? pool : PRACTICE_QUESTIONS
    const shuffled = [...finalPool].sort(() => Math.random() - 0.5)
    const picked: PracticeQuestion[] = []
    while (picked.length < count && shuffled.length > 0) {
      for (let i = 0; i < shuffled.length && picked.length < count; i++) {
        const base = shuffled[i]
        picked.push(picked.length < shuffled.length ? base : { ...base, id: `${base.id}-set${picked.length + 1}` })
      }
    }
    const title = mode === 'mock'
      ? `${selectedExamName} Auto-Mock (${picked.length} Qs)`
      : `${selectedExamName} — ${activeSub === 'All' ? 'Objective Practice' : activeSub}`

    launchQuestions(title, picked, Math.max(10, Math.ceil(picked.length * 1.2)))
  }

  const summary = useMemo(() => {
    let correct = 0
    let wrong = 0
    let skipped = 0
    for (const q of questions) {
      const sel = answers[q.id]
      if (!sel) skipped++
      else if (sel === q.correct) correct++
      else wrong++
    }
    const score = Number((correct * blueprint.positiveMarks - wrong * blueprint.negativeMarks).toFixed(2))
    const maxScore = Number((questions.length * blueprint.positiveMarks).toFixed(2))
    const attempted = correct + wrong
    const accuracy = attempted ? Number(((correct / attempted) * 100).toFixed(1)) : 0
    return { correct, wrong, skipped, score, maxScore, accuracy }
  }, [questions, answers, blueprint])

  function finishTest() {
    setRunning(false)
    setSubmitted(true)
    if (authUser && questions.length > 0) {
      void fetch('/api/progress', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: `mock-${Date.now()}`,
          kind: 'mock-test',
          title: activeTitle,
          score: summary.score,
          maxScore: summary.maxScore,
          correct: summary.correct,
          wrong: summary.wrong,
          skipped: summary.skipped,
          accuracy: summary.accuracy
        })
      }).then(() => onTestSaved?.()).catch(() => {})
    }
  }

  if (running || submitted) {
    const q = questions[idx]
    return (
      <div className="eg-container">
        <div className="eg-card" style={{ marginBottom: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <strong>{activeTitle}</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {hi ? `प्रश्न ${idx + 1} / ${questions.length}` : `Question ${idx + 1} of ${questions.length}`}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!submitted && (
              <span className="eg-badge accent" style={{ fontSize: '0.95rem', padding: '6px 12px' }}>
                ⏱ {formatClock(secondsLeft)}
              </span>
            )}
            {!submitted ? (
              <button type="button" className="eg-btn-accent" onClick={finishTest}>
                {hi ? 'टेस्ट सबमिट करें' : 'Submit Test'}
              </button>
            ) : (
              <button type="button" className="eg-btn-outline" onClick={() => { setRunning(false); setSubmitted(false) }}>
                {hi ? '← वापस जाएं' : '← Back to Tests'}
              </button>
            )}
          </div>
        </div>

        {submitted && (
          <div className="eg-card" style={{ marginBottom: 16 }}>
            <h3 style={{ margin: '0 0 8px' }}>{hi ? 'टेस्ट परिणाम व विश्लेषण' : 'Test Result & Analysis'}</h3>
            <div className="eg-kpi-grid">
              <div className="eg-kpi"><div className="eg-kpi-val" style={{ color: 'var(--primary)' }}>{summary.score}/{summary.maxScore}</div><div className="eg-kpi-lbl">Score</div></div>
              <div className="eg-kpi"><div className="eg-kpi-val" style={{ color: 'var(--success)' }}>{summary.correct}</div><div className="eg-kpi-lbl">Correct</div></div>
              <div className="eg-kpi"><div className="eg-kpi-val" style={{ color: 'var(--danger)' }}>{summary.wrong}</div><div className="eg-kpi-lbl">Wrong</div></div>
              <div className="eg-kpi"><div className="eg-kpi-val">{summary.accuracy}%</div><div className="eg-kpi-lbl">Accuracy</div></div>
            </div>
          </div>
        )}

        {q && (
          <div className="eg-cbt-layout">
            <div className="eg-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span className="eg-badge">{q.subject} · {q.topic}</span>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>+{blueprint.positiveMarks} / -{blueprint.negativeMarks}</span>
              </div>

              <p style={{ fontSize: '1.05rem', fontWeight: 600, lineHeight: 1.55, marginBottom: 16 }}>
                Q{idx + 1}. {hi ? q.questionHi : q.questionEn}
              </p>

              {(['A', 'B', 'C', 'D'] as const).map(opt => {
                const selected = answers[q.id] === opt
                const isCorrect = submitted && q.correct === opt
                const isWrong = submitted && selected && q.correct !== opt
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitted}
                    className={`eg-option-btn ${selected ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                    onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                  >
                    <strong>({opt})</strong>
                    <span>{hi ? q.optionsHi[opt] : q.optionsEn[opt]}</span>
                  </button>
                )
              })}

              {submitted && (q.explanationHi || q.explanationEn) && (
                <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: 'var(--surface-alt)', fontSize: '0.88rem' }}>
                  <strong>{hi ? 'व्याख्या:' : 'Explanation:'}</strong> {hi ? q.explanationHi : q.explanationEn}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 16 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="eg-btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                    {hi ? '← पिछला' : '← Prev'}
                  </button>
                  {!submitted && (
                    <button
                      type="button"
                      className="eg-btn-outline"
                      onClick={() => setMarked(prev => prev.includes(q.id) ? prev.filter(x => x !== q.id) : [...prev, q.id])}
                    >
                      {marked.includes(q.id) ? (hi ? 'रिव्यू हटाएं' : 'Unmark') : (hi ? 'रिव्यू के लिए रखें' : 'Mark Review')}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="eg-btn-primary"
                  disabled={idx === questions.length - 1}
                  onClick={() => setIdx(idx + 1)}
                >
                  {hi ? 'अगला प्रश्न →' : 'Next →'}
                </button>
              </div>
            </div>

            <div className="eg-card">
              <strong style={{ display: 'block', marginBottom: 10 }}>{hi ? 'प्रश्न पैलेट' : 'Question Palette'}</strong>
              <div className="eg-palette-grid">
                {questions.map((item, i) => {
                  const isAns = Boolean(answers[item.id])
                  const isMark = marked.includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`eg-pal-btn ${isMark ? 'marked' : isAns ? 'answered' : ''} ${i === idx ? 'current' : ''}`}
                      onClick={() => setIdx(i)}
                    >
                      {i + 1}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="eg-container">
      <div className="eg-card" style={{ marginBottom: 18 }}>
        <span className="eg-badge auto" style={{ marginBottom: 6 }}>
          {hi ? `${selectedExamName} सिलेबस के अनुसार ऑटो-जेनरेटेड` : `Auto-Aligned to ${selectedExamName} Syllabus`}
        </span>
        <div style={{ marginBottom: 8 }}><span className="eg-badge accent">PATTERN MODEL MOCKS · 2026 CA REFRESHED</span></div>
      
      <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--surface-alt)', border: '1px solid var(--border)', marginBottom: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--primary)' }}>
          {hi ? '🎯 10-प्रश्नों का फ्री ट्रायल मॉक उपलब्ध (फुल 100-प्रश्न टेस्ट और स्कोर हिस्ट्री के लिए लॉगिन करें)' : '🎯 10-Question Free Trial Mock Available (Sign in for Full 100-Q Tests & Score History)'}
        </span>
      </div>

      <h2 style={{ margin: '0 0 14px', fontSize: '1.3rem' }}>
          {hi ? 'मॉक टेस्ट और ऑब्जेक्टिव प्रैक्टिस सेट' : 'Mock Tests & Objective Practice Sets'}
        </h2>

        <div className="eg-grid-4" style={{ marginBottom: 14 }}>
          <div>
            <label className="eg-label">{hi ? 'विषय (Subject)' : 'Subject'}</label>
            <select className="eg-select" value={subject} onChange={e => setSubject(e.target.value as PracticeSubject | 'All')}>
              <option value="All">{hi ? 'सभी विषय (Full Syllabus)' : 'All Subjects (Full Syllabus)'}</option>
              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="eg-label">{hi ? 'कठिनाई स्तर (Difficulty)' : 'Difficulty'}</label>
            <select className="eg-select" value={difficulty} onChange={e => setDifficulty(e.target.value as Difficulty | 'All')}>
              <option value="All">{hi ? 'सभी स्तर' : 'All Levels'}</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="eg-label">{hi ? 'प्रश्नों की संख्या' : 'Number of Questions'}</label>
            <select className="eg-select" value={count} onChange={e => setCount(Number(e.target.value))}>
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={25}>25 Questions</option>
              <option value={50}>50 Questions</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            <button type="button" className="eg-btn-accent" style={{ width: '100%' }} onClick={() => startGeneratedTest('mock')}>
              {hi ? '▶ मॉक टेस्ट शुरू करें' : '▶ Start Mock Test'}
            </button>
          </div>
        </div>
      </div>

      <div className="eg-grid-2">
        {blueprint.sections.map(sec => (
          <div key={sec.subject} className="eg-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <span className="eg-badge" style={{ marginBottom: 6 }}>{selectedExamName} · {sec.weightage}% Weightage</span>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>{sec.subject}</h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {(hi ? sec.topicsHi : sec.topicsEn).join(', ')}
              </p>
            </div>
            <button
              type="button"
              className="eg-btn-primary"
              onClick={() => {
                setSubject(sec.subject)
                startGeneratedTest('practice', sec.subject)
              }}
            >
              {hi ? 'प्रैक्टिस करें' : 'Practice'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
