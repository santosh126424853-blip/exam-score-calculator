import React, { useMemo, useState } from 'react'

interface DailyQuizCardProps {
  hi: boolean
  selectedExamName: string
  onOpenMock?: () => void
}

interface QuizQuestion {
  id: string
  tab: 'ca' | 'subject'
  date?: string
  subjectKey?: string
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
    id: 'ca-2026-12-03',
    tab: 'ca',
    date: '2026-12-03',
    subjectTag: 'करंट अफेयर्स · 03 Dec 2026',
    qHi: 'भारत के किस शहर में देश की पहली पूर्णतः सौर ऊर्जा संचालित रेल कोच रखरखाव कार्यशाला (Solar Rail Workshop) का उद्घाटन किया गया?',
    qEn: 'In which Indian city was the country’s first fully solar-powered rail coach maintenance workshop inaugurated?',
    optionsHi: ['भोपाल, मध्य प्रदेश', 'कोटा, राजस्थान', 'वडोदरा, गुजरात', 'बिलासपुर, छत्तीसगढ़'],
    optionsEn: ['Bhopal, Madhya Pradesh', 'Kota, Rajasthan', 'Vadodara, Gujarat', 'Bilaspur, Chhattisgarh'],
    correctIndex: 0,
    stepsHi: 'स्थान: भोपाल (मध्य प्रदेश) | पश्चिम मध्य रेलवे (WCR) की कोच रखरखाव कार्यशाला की छत पर 2.5 MW सोलर प्लांट स्थापित किया गया है।',
    stepsEn: 'Location: Bhopal, Madhya Pradesh | A 2.5 MW rooftop solar plant powers the coach maintenance unit under West Central Railway.'
  },
  {
    id: 'ca-2026-12-02',
    tab: 'ca',
    date: '2026-12-02',
    subjectTag: 'अर्थव्यवस्था एवं बैंकिंग · 02 Dec 2026',
    qHi: 'भारतीय रिज़र्व बैंक (RBI) की मौद्रिक नीति समिति (MPC) ने पॉलिसी रेपो दर (Repo Rate) किस स्तर पर स्थिर रखी है?',
    qEn: 'At what level has the Reserve Bank of India (RBI) Monetary Policy Committee (MPC) kept the policy Repo Rate?',
    optionsHi: ['6.25%', '6.50%', '6.00%', '5.75%'],
    optionsEn: ['6.25%', '6.50%', '6.00%', '5.75%'],
    correctIndex: 1,
    stepsHi: 'RBI MPC ने खुदरा मुद्रास्फीति को 4% के लक्ष्य के अनुरूप रखने के लिए रेपो दर 6.50% पर अपरिवर्तित रखी।',
    stepsEn: 'RBI MPC retained the policy Repo Rate at 6.50% to keep retail inflation aligned with the 4% medium-term target.'
  },
  {
    id: 'ca-2026-12-01',
    tab: 'ca',
    date: '2026-12-01',
    subjectTag: 'विज्ञान एवं अंतरिक्ष · 01 Dec 2026',
    qHi: 'ISRO के नए पुन: प्रयोज्य प्रक्षेपण यान (RLV) मिशन का मुख्य उद्देश्य क्या है?',
    qEn: 'What is the primary objective of ISRO’s Reusable Launch Vehicle (RLV) mission?',
    optionsHi: ['प्रक्षेपण लागत घटाना और पेलोड का सुरक्षित पुनर्प्रयोग', 'केवल मौसम उपग्रह छोड़ना', 'समुद्री सर्वेक्षण करना', 'अंतरिक्ष पर्यटन स्टेशन बनाना'],
    optionsEn: ['Reduce launch cost and enable safe payload recovery', 'Launch only weather satellites', 'Conduct ocean surveys', 'Build a space tourism hotel'],
    correctIndex: 0,
    stepsHi: 'RLV तकनीक से रॉकेट चरणों को सुरक्षित वापस लाकर पुनः उपयोग किया जा सकता है, जिससे अंतरिक्ष प्रक्षेपण लागत काफी कम होती है।',
    stepsEn: 'RLV technology enables safe recovery and reuse of launch stages, significantly lowering orbital launch costs.'
  },
  {
    id: 'sub-math-1',
    tab: 'subject',
    subjectKey: 'Mathematics',
    subjectTag: 'गणित · Profit & Loss',
    qHi: 'यदि किसी वस्तु का क्रय मूल्य (CP) ₹800 है और इसे 15% लाभ पर बेचा जाता है, तो विक्रय मूल्य (SP) क्या होगा?',
    qEn: 'If the Cost Price (CP) of an article is ₹800 and it is sold at a 15% profit, what is the Selling Price (SP)?',
    optionsHi: ['₹900', '₹920', '₹940', '₹880'],
    optionsEn: ['₹900', '₹920', '₹940', '₹880'],
    correctIndex: 1,
    formulaHi: 'SP = CP × (100 + लाभ%) / 100',
    formulaEn: 'SP = CP × (100 + Profit%) / 100',
    stepsHi: 'चरण 1: CP = ₹800, लाभ = 15% | चरण 2: SP = 800 × 115 / 100 = ₹920।',
    stepsEn: 'Step 1: CP = ₹800, Profit = 15% | Step 2: SP = 800 × 115 / 100 = ₹920.',
    trickHi: '800 का 10% = ₹80 और 5% = ₹40 → कुल लाभ ₹120 → 800 + 120 = ₹920।',
    trickEn: '10% of 800 = ₹80 + 5% = ₹40 → Profit ₹120 → 800 + 120 = ₹920.'
  },
  {
    id: 'sub-reas-1',
    tab: 'subject',
    subjectKey: 'Reasoning',
    subjectTag: 'तर्कशक्ति · Number Series',
    qHi: 'दी गई श्रृंखला में अगला पद ज्ञात कीजिए: 6, 11, 21, 36, 56, ?',
    qEn: 'Find the next term in the series: 6, 11, 21, 36, 56, ?',
    optionsHi: ['76', '81', '86', '91'],
    optionsEn: ['76', '81', '86', '91'],
    correctIndex: 1,
    formulaHi: 'अंतर पैटर्न: +5, +10, +15, +20, +25',
    formulaEn: 'Difference Pattern: +5, +10, +15, +20, +25',
    stepsHi: '6+5=11, 11+10=21, 21+15=36, 36+20=56, 56+25=81।',
    stepsEn: '6+5=11, 11+10=21, 21+15=36, 36+20=56, 56+25=81.',
    trickHi: 'अंतर हर कदम पर +5 बढ़ रहा है — 56 + 25 = 81।',
    trickEn: 'Step differences increase by +5 — 56 + 25 = 81.'
  },
  {
    id: 'sub-gk-1',
    tab: 'subject',
    subjectKey: 'General Awareness',
    subjectTag: 'सामान्य अध्ययन · Indian Polity',
    qHi: 'भारतीय संविधान के किस अनुच्छेद (Article) में संवैधानिक उपचारों का अधिकार दिया गया है?',
    qEn: 'Which Article of the Indian Constitution provides the Right to Constitutional Remedies?',
    optionsHi: ['अनुच्छेद 19', 'अनुच्छेद 21', 'अनुच्छेद 32', 'अनुच्छेद 44'],
    optionsEn: ['Article 19', 'Article 21', 'Article 32', 'Article 44'],
    correctIndex: 2,
    stepsHi: 'अनुच्छेद 32 के अंतर्गत सर्वोच्च न्यायालय को बंदी प्रत्यक्षीकरण, परमादेश आदि रिट जारी करने का अधिकार है।',
    stepsEn: 'Under Article 32, the Supreme Court can issue writs such as Habeas Corpus and Mandamus to enforce Fundamental Rights.'
  },
  {
    id: 'sub-eng-1',
    tab: 'subject',
    subjectKey: 'English',
    subjectTag: 'अंग्रेज़ी · Idioms & Phrases',
    qHi: 'Choose the meaning of the idiom: "To bite the bullet".',
    qEn: 'Choose the meaning of the idiom: "To bite the bullet".',
    optionsHi: ['To avoid a difficult task', 'To face a difficult situation bravely', 'To complain loudly', 'To leave abruptly'],
    optionsEn: ['To avoid a difficult task', 'To face a difficult situation bravely', 'To complain loudly', 'To leave abruptly'],
    correctIndex: 1,
    stepsHi: '"To bite the bullet" का अर्थ है किसी कठिन या अप्रिय परिस्थिति का साहसपूर्वक सामना करना।',
    stepsEn: '"To bite the bullet" means to accept and face a difficult or unpleasant situation with courage.'
  }
]

const SAVED_KEY = 'eg_saved_questions_v1'
const REPORT_KEY = 'eg_reported_questions_v1'

export const DailyQuizCard: React.FC<DailyQuizCardProps> = ({ hi, selectedExamName }) => {
  const [activeTab, setActiveTab] = useState<'ca' | 'subject' | 'saved'>('ca')
  const [selectedDate, setSelectedDate] = useState<string>('ALL')
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL')
  const [idx, setIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null)
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]') } catch { return [] }
  })
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('answer')
  const [reportMsg, setReportMsg] = useState('')

  const caDates = useMemo(() => {
    return Array.from(new Set(QUIZ_BANK.filter(q => q.tab === 'ca' && q.date).map(q => q.date!)))
  }, [])

  const subjectKeys = useMemo(() => {
    return Array.from(new Set(QUIZ_BANK.filter(q => q.tab === 'subject' && q.subjectKey).map(q => q.subjectKey!)))
  }, [])

  const list = useMemo(() => {
    if (activeTab === 'saved') return QUIZ_BANK.filter(q => savedIds.includes(q.id))
    if (activeTab === 'ca') {
      return QUIZ_BANK.filter(q => q.tab === 'ca' && (selectedDate === 'ALL' || q.date === selectedDate))
    }
    return QUIZ_BANK.filter(q => q.tab === 'subject' && (selectedSubject === 'ALL' || q.subjectKey === selectedSubject))
  }, [activeTab, selectedDate, selectedSubject, savedIds])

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <div>
          <span className="eg-badge accent">
            {hi ? `डेली प्रैक्टिस क्विज़ · ${selectedExamName}` : `Daily Practice Quiz · ${selectedExamName}`}
          </span>
          <h2 style={{ margin: '6px 0 0', fontSize: '1.15rem' }}>
            {hi ? 'सिलेबस-आधारित डेली क्विज़' : 'Syllabus-Based Daily Quiz'}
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

      {activeTab === 'ca' && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => { setSelectedDate('ALL'); setIdx(0); setSelectedOpt(null) }}
            style={{ padding: '4px 9px', borderRadius: 999, border: '1px solid var(--border)', background: selectedDate === 'ALL' ? 'var(--accent)' : 'var(--surface-alt)', color: selectedDate === 'ALL' ? '#fff' : 'var(--text)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
          >
            {hi ? 'सभी तारीखें' : 'All Dates'}
          </button>
          {caDates.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => { setSelectedDate(d); setIdx(0); setSelectedOpt(null) }}
              style={{ padding: '4px 9px', borderRadius: 999, border: '1px solid var(--border)', background: selectedDate === d ? 'var(--accent)' : 'var(--surface-alt)', color: selectedDate === d ? '#fff' : 'var(--text)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      {activeTab === 'subject' && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => { setSelectedSubject('ALL'); setIdx(0); setSelectedOpt(null) }}
            style={{ padding: '4px 9px', borderRadius: 999, border: '1px solid var(--border)', background: selectedSubject === 'ALL' ? 'var(--accent)' : 'var(--surface-alt)', color: selectedSubject === 'ALL' ? '#fff' : 'var(--text)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
          >
            {hi ? 'सभी विषय' : 'All Subjects'}
          </button>
          {subjectKeys.map(sk => (
            <button
              key={sk}
              type="button"
              onClick={() => { setSelectedSubject(sk); setIdx(0); setSelectedOpt(null) }}
              style={{ padding: '4px 9px', borderRadius: 999, border: '1px solid var(--border)', background: selectedSubject === sk ? 'var(--accent)' : 'var(--surface-alt)', color: selectedSubject === sk ? '#fff' : 'var(--text)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
            >
              {sk}
            </button>
          ))}
        </div>
      )}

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
                  <strong>📐 {hi ? 'सूत्र:' : 'Formula:'}</strong> {hi ? current.formulaHi : current.formulaEn}
                </div>
              )}
              <div style={{ marginBottom: current.trickHi ? 4 : 0 }}>
                <strong>📝 {hi ? 'विस्तृत हल:' : 'Step-by-Step Solution:'}</strong> {hi ? current.stepsHi : current.stepsEn}
              </div>
              {current.trickHi && (
                <div style={{ color: 'var(--accent)', fontWeight: 700 }}>
                  ⚡ {hi ? 'एग्जाम ट्रिक:' : 'Exam Shortcut:'} {hi ? current.trickHi : current.trickEn}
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
                {savedIds.includes(current.id) ? (hi ? '🔖 सेव्ड' : '🔖 Saved') : (hi ? '🔖 सेव करें' : '🔖 Save Question')}
              </button>
              <button
                type="button"
                onClick={() => setReportOpen(r => !r)}
                style={{ padding: '5px 10px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: '#ef4444', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
              >
                🚩 {hi ? 'त्रुटि रिपोर्ट' : 'Report Error'}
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
                <option value="question">{hi ? 'प्रश्न गलत है' : 'Question is wrong'}</option>
                <option value="answer">{hi ? 'उत्तर गलत है' : 'Answer key is wrong'}</option>
                <option value="solution">{hi ? 'हल गलत है' : 'Solution is wrong'}</option>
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
