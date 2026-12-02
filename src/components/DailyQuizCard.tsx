import React, { useState } from 'react'

interface DailyQuizCardProps {
  hi: boolean
  selectedExamName: string
  onOpenMock?: () => void
}

interface QuizQuestion {
  id: string
  tab: 'ca' | 'subject'
  subjectTag: string
  qHi: string
  qEn: string
  optionsHi: string[]
  optionsEn: string[]
  correctIndex: number
  formulaHi?: string
  formulaEn?: string
  stepsHi: string
  stepsEn: string
  trickHi?: string
  trickEn?: string
}

const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'ca-2026-1',
    tab: 'ca',
    subjectTag: 'करंट अफेयर्स (Current Affairs)',
    qHi: 'भारत के किस शहर में देश की पहली पूर्णतः सौर ऊर्जा संचालित रेल कोच रखरखाव कार्यशाला (Solar Rail Workshop) का उद्घाटन किया गया?',
    qEn: 'In which Indian city was the country’s first fully solar-powered rail coach maintenance workshop inaugurated?',
    optionsHi: ['भोपाल, मध्य प्रदेश (Bhopal, MP)', 'कोटा, राजस्थान (Kota, Rajasthan)', 'वडोदरा, गुजरात (Vadodara, Gujarat)', 'बिलासपुर, छत्तीसगढ़ (Bilaspur, CG)'],
    optionsEn: ['Bhopal, Madhya Pradesh', 'Kota, Rajasthan', 'Vadodara, Gujarat', 'Bilaspur, Chhattisgarh'],
    correctIndex: 0,
    stepsHi: 'स्थान (Place): भोपाल | राज्य (State): मध्य प्रदेश | मुख्य तथ्य (Key Fact): पश्चिम मध्य रेलवे (WCR) के अंतर्गत इस कार्यशाला की छत पर 2.5 MW क्षमता का सोलर प्लांट स्थापित किया गया है।',
    stepsEn: 'Place: Bhopal | State: Madhya Pradesh | Key Fact: A 2.5 MW rooftop solar plant powers the entire coach maintenance unit under West Central Railway.'
  },
  {
    id: 'ca-2026-2',
    tab: 'ca',
    subjectTag: 'अर्थव्यवस्था एवं बैंकिंग (Economy & Banking)',
    qHi: 'भारतीय रिज़र्व बैंक (RBI) द्वारा मौद्रिक नीति समिति (MPC) की बैठक में निर्धारित रेपो दर (Repo Rate) किस स्तर पर स्थिर रखी गई है?',
    qEn: 'At what level has the Reserve Bank of India (RBI) Monetary Policy Committee (MPC) kept the policy Repo Rate unchanged?',
    optionsHi: ['6.25%', '6.50%', '6.00%', '5.75%'],
    optionsEn: ['6.25%', '6.50%', '6.00%', '5.75%'],
    correctIndex: 1,
    stepsHi: 'संस्था (Institution): भारतीय रिज़र्व बैंक (RBI) | गवर्नर (Governor): संजय मल्होत्रा | मुख्य तथ्य (Key Fact): मुद्रास्फीति (Inflation) को 4% के लक्ष्य के भीतर रखने हेतु रेपो दर (Repo Rate) 6.50% पर अपरिवर्तित रखी गई।',
    stepsEn: 'Institution: Reserve Bank of India (RBI) | Key Fact: Policy Repo Rate retained at 6.50% to align retail inflation with the 4% medium-term target.'
  },
  {
    id: 'sub-math-1',
    tab: 'subject',
    subjectTag: 'गणित (Mathematics · Profit & Loss)',
    qHi: 'यदि किसी वस्तु का क्रय मूल्य (Cost Price) ₹800 है और इसे 15% लाभ (Profit) पर बेचा जाता है, तो विक्रय मूल्य (Selling Price) क्या होगा?',
    qEn: 'If the Cost Price (CP) of an article is ₹800 and it is sold at a 15% profit, what is the Selling Price (SP)?',
    optionsHi: ['₹900', '₹920', '₹940', '₹880'],
    optionsEn: ['₹900', '₹920', '₹940', '₹880'],
    correctIndex: 1,
    formulaHi: 'विक्रय मूल्य (SP) = क्रय मूल्य (CP) × (100 + लाभ%) / 100',
    formulaEn: 'Selling Price (SP) = CP × (100 + Profit%) / 100',
    stepsHi: 'चरण 1: CP = ₹800, लाभ% = 15% | चरण 2: SP = 800 × 115 / 100 = 8 × 115 = ₹920।',
    stepsEn: 'Step 1: CP = ₹800, Profit% = 15% | Step 2: SP = 800 × 115 / 100 = 8 × 115 = ₹920.',
    trickHi: '800 का 10% = ₹80 और 5% = ₹40 → कुल लाभ = ₹120 → 800 + 120 = ₹920 (5 सेकंड में हल)।',
    trickEn: '10% of 800 = ₹80 and 5% = ₹40 → Total Profit = ₹120 → 800 + 120 = ₹920 (Solved in 5 sec).'
  },
  {
    id: 'sub-reas-1',
    tab: 'subject',
    subjectTag: 'तर्कशक्ति (Reasoning · Number Series)',
    qHi: 'दी गई श्रृंखला (Series) में अगला पद ज्ञात कीजिए: 6, 11, 21, 36, 56, ?',
    qEn: 'Find the next term in the given series: 6, 11, 21, 36, 56, ?',
    optionsHi: ['76', '81', '86', '91'],
    optionsEn: ['76', '81', '86', '91'],
    correctIndex: 1,
    formulaHi: 'अंतर पैटर्न (Difference Pattern): +5, +10, +15, +20, +25',
    formulaEn: 'Difference Pattern: +5, +10, +15, +20, +25',
    stepsHi: 'चरण 1: 6 + 5 = 11 | चरण 2: 11 + 10 = 21 | चरण 3: 21 + 15 = 36 | चरण 4: 36 + 20 = 56 | चरण 5: 56 + 25 = 81।',
    stepsEn: 'Step 1: 6 + 5 = 11 | Step 2: 11 + 10 = 21 | Step 3: 21 + 15 = 36 | Step 4: 36 + 20 = 56 | Step 5: 56 + 25 = 81.',
    trickHi: 'अंतर हर बार 5 बढ़ रहा है (5 का पहाड़ा) — सीधे 56 में 25 जोड़ें = 81।',
    trickEn: 'Differences increase by +5 each step — directly add 25 to 56 = 81.'
  }
]

const SAVED_KEY = 'eg_saved_questions_v1'
const REPORT_KEY = 'eg_reported_questions_v1'

export const DailyQuizCard: React.FC<DailyQuizCardProps> = ({ hi, selectedExamName }) => {
  const [activeTab, setActiveTab] = useState<'ca' | 'subject' | 'saved'>('ca')
  const [idx, setIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') } catch { return [] }
  })
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('answer')
  const [reportMsg, setReportMsg] = useState('')

  const list = activeTab === 'saved'
    ? QUIZ_BANK.filter(q => savedIds.includes(q.id))
    : QUIZ_BANK.filter(q => q.tab === activeTab)

  const current = list[idx] || list[0]

  function toggleSave(id: string) {
    const next = savedIds.includes(id) ? savedIds.filter(x => x !== id) : [...savedIds, id]
    setSavedIds(next)
    localStorage.setItem(SAVED_KEY, JSON.stringify(next))
  }

  function submitReport(e: React.FormEvent) {
    e.preventDefault()
    if (!current) return
    try {
      const existing = JSON.parse(localStorage.getItem(REPORT_KEY) || '[]')
      existing.unshift({
        id: current.id,
        reason: reportReason,
        question: hi ? current.qHi : current.qEn,
        date: new Date().toISOString().slice(0, 10)
      })
      localStorage.setItem(REPORT_KEY, JSON.stringify(existing))
    } catch {}
    setReportOpen(false)
    setReportMsg(hi ? '✅ त्रुटि रिपोर्ट एडमिन को भेज दी गई है।' : '✅ Error report submitted to Admin.')
    setTimeout(() => setReportMsg(''), 3000)
  }

  return (
    <section className="eg-card" style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div>
          <span className="eg-badge accent">
            {hi ? `डेली प्रैक्टिस क्विज़ · ${selectedExamName}` : `Daily Practice Quiz · ${selectedExamName}`}
          </span>
          <h2 style={{ margin: '6px 0 0', fontSize: '1.15rem' }}>
            {hi ? 'सिलेबस-आधारित डेली क्विज़ (Syllabus-Based Daily Quiz)' : 'Syllabus-Based Daily Quiz'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => { setActiveTab('ca'); setIdx(0); setSelectedOpt(null) }}
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: activeTab === 'ca' ? 'var(--accent)' : 'var(--surface-alt)',
              color: activeTab === 'ca' ? '#fff' : 'var(--text)',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {hi ? '1. तारीख-वार करंट अफेयर्स' : '1. Date-wise CA Quiz'}
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('subject'); setIdx(0); setSelectedOpt(null) }}
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: activeTab === 'subject' ? 'var(--accent)' : 'var(--surface-alt)',
              color: activeTab === 'subject' ? '#fff' : 'var(--text)',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {hi ? '2. विषय-वार सिलेबस क्विज़' : '2. Subject-wise Syllabus Quiz'}
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('saved'); setIdx(0); setSelectedOpt(null) }}
            style={{
              padding: '6px 11px',
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: activeTab === 'saved' ? 'var(--accent)' : 'var(--surface-alt)',
              color: activeTab === 'saved' ? '#fff' : 'var(--text)',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            🔖 {hi ? `सेव्ड (${savedIds.length})` : `Saved (${savedIds.length})`}
          </button>
        </div>
      </div>

      {!current ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
          {hi ? 'अभी कोई प्रश्न सेव नहीं है। किसी भी प्रश्न पर "🔖 Save" दबाकर रिवीजन नोटबुक में जोड़ें।' : 'No saved questions yet. Click "🔖 Save" on any question to add it to your revision notebook.'}
        </p>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <span style={{ fontWeight: 700 }}>{current.subjectTag}</span>
            <span>{hi ? `प्रश्न ${idx + 1} / ${list.length}` : `Question ${idx + 1} / ${list.length}`}</span>
          </div>

          <p style={{ fontWeight: 700, fontSize: '0.96rem', margin: '0 0 12px', lineHeight: 1.5 }}>
            Q{idx + 1}. {hi ? current.qHi : current.qEn}
          </p>

          <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            {(hi ? current.optionsHi : current.optionsEn).map((opt, i) => {
              const isChosen = selectedOpt === i
              const isRight = current.correctIndex === i
              let border = '1px solid var(--border)'
              let bg = 'var(--surface-alt)'
              if (selectedOpt !== null) {
                if (isRight) { border = '1.5px solid #10b981'; bg = 'rgba(16, 185, 129, 0.12)' }
                else if (isChosen) { border = '1.5px solid #ef4444'; bg = 'rgba(239, 68, 68, 0.12)' }
              }
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedOpt(i)}
                  style={{
                    textAlign: 'left',
                    padding: '9px 12px',
                    borderRadius: 8,
                    border,
                    background: bg,
                    color: 'var(--text)',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {String.fromCharCode(65 + i)}. {opt}
                </button>
              )
            })}
          </div>

          {selectedOpt !== null && (
            <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--border)', marginBottom: 12, fontSize: '0.84rem', lineHeight: 1.55 }}>
              {current.formulaHi && (
                <div style={{ marginBottom: 4 }}>
                  <strong>📐 {hi ? 'सूत्र (Formula):' : 'Formula:'}</strong> {hi ? current.formulaHi : current.formulaEn}
                </div>
              )}
              <div style={{ marginBottom: current.trickHi ? 4 : 0 }}>
                <strong>📝 {hi ? 'विस्तृत हल (Step-by-Step):' : 'Step-by-Step Solution:'}</strong> {hi ? current.stepsHi : current.stepsEn}
              </div>
              {current.trickHi && (
                <div style={{ color: 'var(--accent)', fontWeight: 700 }}>
                  ⚡ {hi ? 'एग्जाम हॉल ट्रिक (Exam Shortcut):' : 'Exam Hall Shortcut:'} {hi ? current.trickHi : current.trickEn}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => toggleSave(current.id)}
                style={{ padding: '5px 10px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                {savedIds.includes(current.id) ? (hi ? '🔖 सेव किया गया' : '🔖 Saved') : (hi ? '🔖 सेव करें (Save)' : '🔖 Save Question')}
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(r => !r)}
                style={{ padding: '5px 10px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: '#ef4444', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                🚩 {hi ? 'त्रुटि रिपोर्ट (Report)' : 'Report Error'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => { setIdx(i => Math.max(0, i - 1)); setSelectedOpt(null) }}
                style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem', fontWeight: 700, cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.5 : 1 }}
              >
                ← {hi ? 'पिछला' : 'Prev'}
              </button>
              <button
                type="button"
                disabled={idx >= list.length - 1}
                onClick={() => { setIdx(i => Math.min(list.length - 1, i + 1)); setSelectedOpt(null) }}
                className="eg-btn-primary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', opacity: idx >= list.length - 1 ? 0.5 : 1 }}
              >
                {hi ? 'अगला प्रश्न' : 'Next Question'} →
              </button>
            </div>
          </div>

          {reportMsg && <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#10b981', fontWeight: 700 }}>{reportMsg}</div>}

          {reportOpen && (
            <form onSubmit={submitReport} style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select value={reportReason} onChange={e => setReportReason(e.target.value)} style={{ padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.8rem' }}>
                <option value="question">{hi ? 'प्रश्न गलत है (Wrong Question)' : 'Question is wrong'}</option>
                <option value="answer">{hi ? 'उत्तर गलत है (Wrong Answer)' : 'Answer key is wrong'}</option>
                <option value="solution">{hi ? 'हल गलत है (Wrong Solution)' : 'Solution is wrong'}</option>
              </select>
              <button type="submit" className="eg-btn-primary" style={{ padding: '5px 12px', fontSize: '0.78rem' }}>
                {hi ? 'रिपोर्ट भेजें' : 'Submit Report'}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  )
}
