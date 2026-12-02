import React, { useEffect, useMemo, useState } from 'react'
import { PRACTICE_QUESTIONS } from '../contentData'

interface QuizQuestion {
  id: string
  q: string
  options: string[]
  answerIndex: number
  tag: string
}

export const DailyQuizCard: React.FC<{ hi: boolean; examGroup?: string; examName?: string; onUnlockFullMocks: () => void }> = ({ hi, examGroup = "Railway", examName = "RRB NTPC", onUnlockFullMocks }) => { void examGroup; void examName;
  const todayKey = new Date().toISOString().slice(0, 10)
  const [liveCaQuestions, setLiveCaQuestions] = useState<QuizQuestion[]>([])
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    fetch('/api/current-affairs')
      .then(r => (r.ok ? r.json() : null))
      .then((d: any) => {
        const items = Array.isArray(d?.items) ? d.items.slice(0, 3) : []
        if (items.length >= 2) {
          const generated: QuizQuestion[] = items.map((it: any, idx: number) => {
            const correctCat = it.category || 'National & Policy'
            const distractors = ['Sports', 'Defence', 'Science & Space', 'Economy & Banking'].filter(c => c !== correctCat).slice(0, 3)
            return {
              id: `ca-dq-${idx}`,
              tag: 'Today CA',
              q: hi
                ? `ताज़ा करंट अफेयर्स समाचार: "${String(it.title || '').slice(0, 120)}" किस श्रेणी से संबंधित है?`
                : `Current Affairs Update: "${String(it.title || '').slice(0, 120)}" belongs to which category?`,
              options: [correctCat, ...distractors],
              answerIndex: 0
            }
          })
          setLiveCaQuestions(generated)
        }
      })
      .catch(() => {})
  }, [hi])

  const dailyQuestions = useMemo(() => {
    const mapped: QuizQuestion[] = PRACTICE_QUESTIONS.map(sq => {
      const opts = hi ? sq.optionsHi : sq.optionsEn;
      const arr = [opts.A, opts.B, opts.C, opts.D];
      const idx = ['A', 'B', 'C', 'D'].indexOf((sq as any).answer || (sq as any).correctOption || "A");
      return {
        id: sq.id,
        tag: sq.subject,
        q: hi ? sq.questionHi : sq.questionEn,
        options: arr,
        answerIndex: idx >= 0 ? idx : 0
      };
    })
    const daySeed = Number(todayKey.replace(/-/g, '')) || 1
    const shift = daySeed % Math.max(1, mapped.length)
    const rotated = [...mapped.slice(shift), ...mapped.slice(0, shift)]
    return [...liveCaQuestions, ...rotated].slice(0, 10)
  }, [liveCaQuestions, todayKey, hi])

  const current = dailyQuestions[step]
  const score = dailyQuestions.reduce((acc, q, idx) => (answers[idx] === q.answerIndex ? acc + 1 : acc), 0)

  return (
    <section className="eg-card" style={{ marginBottom: 20, borderLeft: '4px solid var(--accent)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div>
          <span className="eg-badge accent" style={{ marginBottom: 6 }}>
            {hi ? `डेली क्विज़ · ${todayKey}` : `DAILY QUIZ · ${todayKey}`}
          </span>
          <h2 style={{ margin: 0, fontSize: '1.18rem' }}>
            {hi ? 'आज का 10-प्रश्न फ्री डेली क्विज़ (Current Affairs + GK + Maths)' : "Today's Free 10-Question Daily Quiz"}
          </h2>
        </div>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--primary)' }}>
          {submitted
            ? `${hi ? 'आपका स्कोर' : 'Your Score'}: ${score} / ${dailyQuestions.length}`
            : `${hi ? 'प्रश्न' : 'Question'} ${step + 1} / ${dailyQuestions.length}`}
        </span>
      </div>

      {!submitted && current ? (
        <div>
          <div style={{ display: 'inline-block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 6 }}>
            #{current.tag}
          </div>
          <p style={{ fontWeight: 600, fontSize: '0.95rem', margin: '0 0 12px', lineHeight: 1.5 }}>
            Q{step + 1}. {current.q}
          </p>
          <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
            {current.options.map((opt, idx) => {
              const selected = answers[step] === idx
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswers(prev => ({ ...prev, [step]: idx }))}
                  style={{
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: selected ? '2px solid var(--primary)' : '1px solid var(--border)',
                    background: selected ? 'rgba(15, 76, 129, 0.08)' : 'var(--surface-alt)',
                    color: 'var(--text)',
                    fontWeight: selected ? 700 : 500,
                    cursor: 'pointer'
                  }}
                >
                  <strong>{String.fromCharCode(65 + idx)}.</strong> {opt}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <button type="button" className="eg-btn-outline" disabled={step === 0} onClick={() => setStep(s => Math.max(0, s - 1))}>
              {hi ? '← पिछला' : '← Prev'}
            </button>
            {step < dailyQuestions.length - 1 ? (
              <button type="button" className="eg-btn-primary" onClick={() => setStep(s => s + 1)}>
                {hi ? 'अगला प्रश्न →' : 'Next Question →'}
              </button>
            ) : (
              <button type="button" className="eg-btn-primary" onClick={() => setSubmitted(true)}>
                {hi ? 'क्विज़ सबमिट करें ✓' : 'Submit Daily Quiz ✓'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div style={{ padding: 14, borderRadius: 12, background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: 4 }}>
            {hi ? `बधाई हो! आज का स्कोर: ${score}/${dailyQuestions.length}` : `Completed! Today's Score: ${score}/${dailyQuestions.length}`}
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
            {hi
              ? 'फुल 100-प्रश्नों के PYQ पेपर और पैटर्न मॉडल मॉक टेस्ट देने के लिए लॉगिन करें।'
              : 'Sign in to unlock full 100-question PYQ papers and pattern-based model mock tests.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="eg-btn-primary" onClick={onUnlockFullMocks}>
              {hi ? 'फुल मॉक और PYQ अनलॉक करें →' : 'Unlock Full Mocks & PYQs →'}
            </button>
            <button type="button" className="eg-btn-outline" onClick={() => { setAnswers({}); setStep(0); setSubmitted(false) }}>
              {hi ? 'दोबारा खेलें ↻' : 'Retake Quiz ↻'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
