import React, { useState } from 'react'
import { getAllExamBlueprints, saveCustomExamBlueprint, type ExamBlueprint } from '../data/syllabusBlueprint'
import { parseResponseSheetOrPdfText, savePaperToPyqArchive } from '../utils/pyqParser'

const ADMIN_PIN = '2026'

export const AdminPanelPage: React.FC<{ hi: boolean; onBack: () => void }> = ({ hi, onBack }) => {
  const [authed, setAuthed] = useState<boolean>(() => sessionStorage.getItem('eg_admin_ok') === '1')
  const [pin, setPin] = useState('')
  const [pinErr, setPinErr] = useState(false)

  // PYQ Importer State
  const [examName, setExamName] = useState('RRB NTPC')
  const [examDate, setExamDate] = useState('2026-12-02')
  const [shiftLabel, setShiftLabel] = useState('Shift-1 (Morning)')
  const [expectedTotal, setExpectedTotal] = useState(120)
  const [rawContent, setRawContent] = useState('')
  const [importMsg, setImportMsg] = useState('')

  // New Vacancy & Syllabus Quick-Add State
  const [newVacancyName, setNewVacancyName] = useState('')
  const [newVacancyGroup, setNewVacancyGroup] = useState<'Railway' | 'SSC' | 'Banking' | 'Police'>('Railway')
  const [newTotalQ, setNewTotalQ] = useState(100)
  const [newDuration, setNewDuration] = useState(90)
  const [newNegMark, setNewNegMark] = useState(0.33)
  const [vacancySavedMsg, setVacancySavedMsg] = useState('')

  // Reported Errors Queue
  const [reports, setReports] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('eg_reported_questions_v1') || '[]') } catch { return [] }
  })

  function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (pin.trim() === ADMIN_PIN) {
      sessionStorage.setItem('eg_admin_ok', '1')
      setAuthed(true)
      setPinErr(false)
    } else {
      setPinErr(true)
    }
  }

  function handleImportPyq(e: React.FormEvent) {
    e.preventDefault()
    if (!rawContent.trim()) return
    const parsed = parseResponseSheetOrPdfText(rawContent, { examName, shiftLabel, examDate, expectedTotal })
    savePaperToPyqArchive(parsed)
    setImportMsg(
      hi
        ? `✅ ${parsed.examName} (${parsed.shiftLabel}) में ${parsed.extractedCount} / ${parsed.expectedCount} प्रश्न साफ करके "ExamGati" वॉटरमार्क के साथ PYQ आर्काइव में जोड़ दिए गए हैं।`
        : `✅ Extracted ${parsed.extractedCount} / ${parsed.expectedCount} clean questions with "ExamGati" watermark into PYQ Archive.`
    )
    setRawContent('')
  }

  function handleAddVacancySyllabus(e: React.FormEvent) {
    e.preventDefault()
    if (!newVacancyName.trim()) return
    const bp: ExamBlueprint = {
      id: newVacancyName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      group: newVacancyGroup,
      name: newVacancyName.trim(),
      totalQuestions: Number(newTotalQ) || 100,
      durationMinutes: Number(newDuration) || 90,
      positiveMark: 1,
      negativeMark: Number(newNegMark) || 0,
      caTags: [newVacancyGroup, 'National'],
      subjects: [
        { key: 'GK', nameHi: 'सामान्य जागरूकता (General Awareness)', nameEn: 'General Awareness', weightage: '35%', topicsHi: ['करंट अफेयर्स (Current Affairs)', 'स्थैतिक GK (Static GK)'], topicsEn: ['Current Affairs', 'Static GK'] },
        { key: 'Maths', nameHi: 'गणित (Mathematics)', nameEn: 'Mathematics', weightage: '35%', topicsHi: ['अंकगणित (Arithmetic)', 'प्रतिशत (Percentage)'], topicsEn: ['Arithmetic', 'Percentage'] },
        { key: 'Reasoning', nameHi: 'तर्कशक्ति (Reasoning)', nameEn: 'Reasoning', weightage: '30%', topicsHi: ['श्रृंखला (Series)', 'कोडिंग (Coding)'], topicsEn: ['Series', 'Coding'] }
      ]
    }
    saveCustomExamBlueprint(bp)
    setVacancySavedMsg(hi ? `✅ नई भर्ती "${bp.name}" का सिलेबस ब्लूप्रिंट पूरे प्लेटफॉर्म पर सक्रिय हो गया है!` : `✅ Syllabus blueprint for "${bp.name}" is now active across the platform!`)
    setNewVacancyName('')
  }

  function dismissReport(index: number) {
    const updated = reports.filter((_, idx) => idx !== index)
    setReports(updated)
    localStorage.setItem('eg_reported_questions_v1', JSON.stringify(updated))
  }

  if (!authed) {
    return (
      <div className="eg-container" style={{ maxWidth: 420, marginTop: 32 }}>
        <section className="eg-card">
          <span className="eg-badge accent">Founder Control Access</span>
          <h1 style={{ fontSize: '1.25rem', margin: '10px 0 6px' }}>ExamGati Admin Login</h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
            {hi ? 'केवल एडमिन के लिए सुरक्षित नियंत्रण पैनल।' : 'Restricted control panel for platform administrator.'}
          </p>
          <form onSubmit={handleLogin} style={{ display: 'grid', gap: 10 }}>
            <input
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder={hi ? 'Admin PIN दर्ज करें (Default: 2026)' : 'Enter Admin PIN (Default: 2026)'}
              style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)' }}
            />
            {pinErr && <span style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 700 }}>गलत PIN — कृपया पुनः प्रयास करें।</span>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="eg-btn-primary">Login</button>
              <button type="button" className="eg-icon-btn" style={{ width: 'auto', padding: '8px 14px' }} onClick={onBack}>Back</button>
            </div>
          </form>
        </section>
      </div>
    )
  }

  return (
    <div className="eg-container" style={{ maxWidth: 960 }}>
      <section className="eg-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="eg-badge accent">Watermark: ExamGati (Domain-Independent)</span>
            <h1 style={{ margin: '6px 0 2px', fontSize: '1.35rem' }}>ExamGati Founder Control Dashboard</h1>
          </div>
          <button type="button" className="eg-icon-btn" style={{ width: 'auto', padding: '6px 12px' }} onClick={onBack}>
            ← {hi ? 'साइट पर लौटें' : 'Back to Site'}
          </button>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 18 }}>
        {/* 1. PYQ & Answer Key Importer */}
        <section className="eg-card">
          <h2 style={{ fontSize: '1.05rem', margin: '0 0 8px' }}>1. PYQ / Answer Key One-Click Importer</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 10px' }}>
            {hi ? 'थर्ड-पार्टी ब्रांडिंग हटाकर 100% प्रश्न (120/120 Lock) और "ExamGati" वॉटरमार्क के साथ सेव करें।' : 'Strips third-party branding and saves exact question count with ExamGati watermark.'}
          </p>
          <form onSubmit={handleImportPyq} style={{ display: 'grid', gap: 8 }}>
            <select value={examName} onChange={e => setExamName(e.target.value)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)' }}>
              {getAllExamBlueprints().map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
              <input type="date" value={examDate} onChange={e => setExamDate(e.target.value)} style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
              <input type="text" value={shiftLabel} onChange={e => setShiftLabel(e.target.value)} placeholder="Shift-1" style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
              <input type="number" value={expectedTotal} onChange={e => setExpectedTotal(Number(e.target.value))} placeholder="120" style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
            </div>
            <textarea
              rows={4}
              value={rawContent}
              onChange={e => setRawContent(e.target.value)}
              placeholder={hi ? 'PDF का टेक्स्ट या Response Sheet कंटेंट यहाँ पेस्ट करें...' : 'Paste extracted PDF text or Response Sheet content here...'}
              style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.82rem' }}
            />
            <button type="submit" className="eg-btn-primary" style={{ padding: '7px 12px', fontSize: '0.82rem' }}>
              {hi ? 'साफ करें और ExamGati PYQ में जोड़ें' : 'Clean & Publish to ExamGati PYQ'}
            </button>
            {importMsg && <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 700 }}>{importMsg}</div>}
          </form>
        </section>

        {/* 2. New Vacancy & Syllabus Quick-Add */}
        <section className="eg-card">
          <h2 style={{ fontSize: '1.05rem', margin: '0 0 8px' }}>2. New Vacancy Syllabus Quick-Add</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 10px' }}>
            {hi ? 'नई वैकेंसी का नाम और मार्किंग स्कीम जोड़ते ही क्विज़, सिलेबस और स्कोर कैलकुलेटर अपडेट हो जाएंगे।' : 'Add a new exam pattern to automatically sync syllabus, quizzes, and score calculator.'}
          </p>
          <form onSubmit={handleAddVacancySyllabus} style={{ display: 'grid', gap: 8 }}>
            <input type="text" value={newVacancyName} onChange={e => setNewVacancyName(e.target.value)} placeholder="e.g. MP Police Constable 2026" style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.84rem' }} />
            <select value={newVacancyGroup} onChange={e => setNewVacancyGroup(e.target.value as any)} style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)' }}>
              <option value="Railway">Railway</option>
              <option value="SSC">SSC</option>
              <option value="Banking">Banking</option>
              <option value="Police">Police</option>
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
              <input type="number" value={newTotalQ} onChange={e => setNewTotalQ(Number(e.target.value))} placeholder="Questions (100)" style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
              <input type="number" value={newDuration} onChange={e => setNewDuration(Number(e.target.value))} placeholder="Mins (90)" style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
              <input type="number" step="0.01" value={newNegMark} onChange={e => setNewNegMark(Number(e.target.value))} placeholder="Neg (0.33)" style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem' }} />
            </div>
            <button type="submit" className="eg-btn-primary" style={{ padding: '7px 12px', fontSize: '0.82rem' }}>
              {hi ? 'सिलेबस ब्लूप्रिंट सक्रिय करें' : 'Activate Syllabus Blueprint'}
            </button>
            {vacancySavedMsg && <div style={{ fontSize: '0.8rem', color: '#10b981', fontWeight: 700 }}>{vacancySavedMsg}</div>}
          </form>
        </section>
      </div>

      {/* 3. Reported Errors Queue */}
      <section className="eg-card">
        <h2 style={{ fontSize: '1.05rem', margin: '0 0 8px' }}>3. Reported Questions Queue ({reports.length})</h2>
        {reports.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {hi ? 'अभी कोई त्रुटि रिपोर्ट लंबित नहीं है।' : 'No pending question error reports.'}
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {reports.map((r, i) => (
              <div key={i} style={{ padding: 10, borderRadius: 8, background: 'var(--surface-alt)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ fontSize: '0.82rem' }}>
                  <span className="eg-badge accent" style={{ marginRight: 6 }}>{String(r.reason || 'issue').toUpperCase()}</span>
                  <strong>{r.question}</strong>
                  {r.note && <div style={{ color: 'var(--text-muted)', marginTop: 3 }}>Note: {r.note}</div>}
                </div>
                <button type="button" onClick={() => dismissReport(i)} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface)', cursor: 'pointer', fontSize: '0.76rem', fontWeight: 700 }}>
                  Mark Resolved
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
