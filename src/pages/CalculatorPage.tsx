import React, { useEffect, useState } from 'react'
import {
  extractPdfText,
  parseAnswerKeyText,
  parseCombinedText,
  parseHtmlResponseText,
  parseResponseText,
  parseCoachingPyqPdf,
  type ParsedExamText
} from '../pdfReader'
import {
  calculateExamScore,
  type AnswerDocument,
  type AnswerRow,
  type ExamIdentity,
  type ScoreResult
} from '../scoreEngine'
import type { AuthUser, ExtractedPaperQuestion, InputMode } from '../types'

interface CalculatorPageProps {
  hi: boolean
  authUser: AuthUser | null
  selectedExamName: string
  initialUrl?: string
  onClearInitialUrl: () => void
  onPlayExtractedMock: (title: string, questions: ExtractedPaperQuestion[]) => void
  onScoreSaved?: () => void
}


export function detectOfficialMarkingFromText(rawText: string, fallbackExam: string): {
  detectedExam: string
  pos: number
  neg: number
} {
  const t = String(rawText || '').toLowerCase()
  if (/ntpc|cen\s*0[1-9]\/202[4-6]|railway\s*recruitment\s*board|rrb\s*group\s*d|level-1|assistant\s*loco\s*pilot|rrb\s*alp/.test(t)) {
    return { detectedExam: /group\s*d|level-1/.test(t) ? 'RRB Group D' : /alp|loco/.test(t) ? 'RRB ALP' : 'RRB NTPC', pos: 1, neg: 1 / 3 }
  }
  if (/multi\s*tasking|ssc\s*mts|havaldar/.test(t)) return { detectedExam: 'SSC MTS', pos: 3, neg: 1 }
  if (/constable\s*\(gd\)|ssc\s*gd/.test(t)) return { detectedExam: 'SSC GD', pos: 2, neg: 0.25 }
  if (/combined\s*graduate\s*level|ssc\s*cgl|combined\s*higher\s*secondary|ssc\s*chsl/.test(t)) {
    const isTier2 = /tier[\s-]*ii|tier[\s-]*2/.test(t)
    const name = /chsl|higher\s*secondary/.test(t) ? 'SSC CHSL' : 'SSC CGL'
    return isTier2 ? { detectedExam: `${name} (Tier-2)`, pos: 3, neg: 1 } : { detectedExam: name, pos: 2, neg: 0.5 }
  }
  if (/ibps|sbi\s*clerk|sbi\s*po|institute\s*of\s*banking/.test(t)) {
    return { detectedExam: /po\b|probationary/.test(t) ? 'IBPS / SBI PO' : 'IBPS / SBI Clerk', pos: 1, neg: 0.25 }
  }
  if (/no\s*negative\s*marking|police\s*constable|mp\s*police|up\s*police/.test(t)) {
    return { detectedExam: 'Police Constable / SI', pos: 1, neg: 0 }
  }
  return { detectedExam: fallbackExam || 'SSC CGL', pos: 2, neg: 0.5 }
}

export const CalculatorPage: React.FC<CalculatorPageProps> = ({
  hi,
  authUser,
  selectedExamName,
  initialUrl,
  onClearInitialUrl,
  onPlayExtractedMock,
  onScoreSaved
}) => {
  const [mode, setMode] = useState<InputMode>('html-link')
  const [urlInput, setUrlInput] = useState(initialUrl || '')
  const [positive, setPositive] = useState<number>(2)
  const [negative, setNegative] = useState<number>(0.5)
  const [exam, setExam] = useState<ExamIdentity>({ examName: selectedExamName, examDate: '', shift: '', set: '' })
  const [keyRows, setKeyRows] = useState<AnswerRow[]>([])
  const [responseRows, setResponseRows] = useState<AnswerRow[]>([])
  const [needSecondPdf, setNeedSecondPdf] = useState(false)
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedPaperQuestion[]>([])
  const [consentChecked, setConsentChecked] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ScoreResult | null>(null)
  const [saveBanner, setSaveBanner] = useState('')

  useEffect(() => {
    if (initialUrl) {
      setMode('html-link')
      setUrlInput(initialUrl)
      void handleFetchUrl(initialUrl)
      onClearInitialUrl()
    }
  }, [initialUrl])

  function applyParsed(parsed: ParsedExamText) {
    if (parsed.exam.examName || parsed.exam.examDate || parsed.exam.shift) {
      setExam(prev => ({
        examName: parsed.exam.examName || prev.examName || selectedExamName,
        examDate: parsed.exam.examDate || prev.examDate,
        shift: parsed.exam.shift || prev.shift,
        set: parsed.exam.set || prev.set
      }))
    }
    if (parsed.markingScheme) {
      setPositive(Number(parsed.markingScheme.marksPerCorrect) || 0)
      setNegative(Number(parsed.markingScheme.negativeMarksPerWrong) || 0)
    }
    if (parsed.answerKey.length) setKeyRows(parsed.answerKey)
    if (parsed.responses.length) setResponseRows(parsed.responses)
    if (parsed.questions?.length) {
      setExtractedQuestions(parsed.questions)
    }
  }

  async function autoSubmitAnonymizedQuestions(
    activeExam: ExamIdentity,
    questions: ExtractedPaperQuestion[]
  ) {
    if (!consentChecked || !questions.length) return
    try {
      const res = await fetch('/api/papers/submit', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examName: activeExam.examName || selectedExamName,
          examDate: activeExam.examDate || '',
          shift: activeExam.shift || '',
          consent: true,
          rightsAttested: true,
          consentVersion: 'examgati-question-bank-v1',
          questions
        })
      })
      if (res.ok) {
        setSaveBanner(
          hi
            ? 'इस पेपर के प्रश्न ऑटोमैटिक PYQ लाइब्रेरी में व्यवस्थित कर दिए गए हैं।'
            : 'Questions automatically organized into the Exam PYQ Library.'
        )
      }
    } catch {
      // Silent background sync; never block score display
    }
  }

  async function handleFetchUrl(targetUrl?: string) {
    const raw = (targetUrl ?? urlInput).trim()
    if (!raw) return
    if (!consentChecked) {
      setError(hi ? 'कृपया आगे बढ़ने के लिए अनुमति बॉक्स पर टिक करें।' : 'Please check the processing consent box to continue.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    setSaveBanner('')
    try {
      const parsedUrl = new URL(raw)
      let html = ''
      if (parsedUrl.hostname.toLowerCase() === 'cdn.digialm.com') {
        const res = await fetch('/api/digialm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: parsedUrl.toString() })
        })
        const data = (await res.json()) as { html?: string; error?: string }
        if (!res.ok || !data.html) throw new Error(data.error || 'URL पढ़ने में समस्या हुई।')
        html = data.html
      } else {
        const res = await fetch(parsedUrl.toString())
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        html = await res.text()
      }
      const parsed = parseHtmlResponseText(html)
      applyParsed(parsed)
      if (parsed.answerKey.length && parsed.responses.length) {
        computeNow(parsed.answerKey, parsed.responses, parsed.exam, parsed.markingScheme, parsed.questions)
      } else {
        setError(hi ? 'इस पेज से प्रश्न/उत्तर नहीं मिल पाए।' : 'Could not detect questions/answers from this link.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'URL लोड नहीं हो सका।')
    } finally {
      setLoading(false)
    }
  }

  async function handlePrimaryPdfOrHtml(file?: File) {
    if (!file) return
    if (!consentChecked) {
      setError(hi ? 'कृपया आगे बढ़ने के लिए अनुमति बॉक्स पर टिक करें।' : 'Please check the processing consent box to continue.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    setSaveBanner('')
    setNeedSecondPdf(false)
    try {
      if (file.name.toLowerCase().endsWith('.html') || file.name.toLowerCase().endsWith('.htm')) {
        const html = await file.text()
        const parsed = parseHtmlResponseText(html)
        applyParsed(parsed)
        if (parsed.answerKey.length && parsed.responses.length) {
          computeNow(parsed.answerKey, parsed.responses, parsed.exam, parsed.markingScheme, parsed.questions)
        }
      } else {
        const text = await extractPdfText(file)
        const parsed = parseCombinedText(text)
        applyParsed(parsed)
        if (parsed.answerKey.length && parsed.responses.length) {
          computeNow(parsed.answerKey, parsed.responses, parsed.exam, parsed.markingScheme, parsed.questions)
        } else {
          // Reveal supporting PDF upload if first PDF only had Key or Response
          const pyqParsed = parseCoachingPyqPdf(text);
          if (pyqParsed.questions.length >= 5) {
            applyParsed({ exam: pyqParsed.exam, answerKey: pyqParsed.answerKey, responses: [], questions: pyqParsed.questions, warnings: [] });
            void autoSubmitAnonymizedQuestions(pyqParsed.exam, pyqParsed.questions);
            onPlayExtractedMock(`${pyqParsed.exam.examName || selectedExamName} (${pyqParsed.questions.length} Qs)`, pyqParsed.questions);
            return;
          }
          const kOnly = parseAnswerKeyText(text)
          const rOnly = parseResponseText(text)
          if (kOnly.answerKey.length) setKeyRows(kOnly.answerKey)
          if (rOnly.responses.length) setResponseRows(rOnly.responses)
          setNeedSecondPdf(true)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फाइल पढ़ने में त्रुटि हुई।')
    } finally {
      setLoading(false)
    }
  }

  async function handleSupportingPdf(file?: File) {
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const text = await extractPdfText(file)
      const kParsed = parseAnswerKeyText(text)
      const rParsed = parseResponseText(text)
      const nextKeys = keyRows.length ? keyRows : kParsed.answerKey
      const nextResps = responseRows.length ? responseRows : rParsed.responses
      setKeyRows(nextKeys)
      setResponseRows(nextResps)
      if (nextKeys.length && nextResps.length) {
        computeNow(nextKeys, nextResps, exam)
      } else {
        setError(hi ? 'दूसरी PDF से भी पूरा मिलान नहीं हो पाया।' : 'Could not match all answers from the supporting PDF.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फाइल पढ़ने में त्रुटि हुई।')
    } finally {
      setLoading(false)
    }
  }

  function computeNow(
    overrideKeys?: AnswerRow[],
    overrideResps?: AnswerRow[],
    overrideExam?: ExamIdentity,
    overrideScheme?: { marksPerCorrect: number; negativeMarksPerWrong: number },
    overrideQuestions?: ExtractedPaperQuestion[]
  ) {
    setError('')
    const pos = overrideScheme ? overrideScheme.marksPerCorrect : Math.max(0, Number(positive) || 0)
    const neg = overrideScheme ? overrideScheme.negativeMarksPerWrong : Math.max(0, Number(negative) || 0)
    const activeExam = overrideExam || exam
    const finalKeys = overrideKeys || keyRows
    const finalResps = overrideResps || responseRows
    const qList = overrideQuestions || extractedQuestions

    if (!finalKeys.length || !finalResps.length) return

    try {
      const keyDoc: AnswerDocument = { source: 'answer-key', exam: activeExam, answers: finalKeys }
      const respDoc: AnswerDocument = { source: 'response-sheet', exam: activeExam, answers: finalResps }
      const res = calculateExamScore(keyDoc, respDoc, { marksPerCorrect: pos, negativeMarksPerWrong: neg })
      setResult(res)

      if (qList.length) {
        void autoSubmitAnonymizedQuestions(activeExam, qList)
      }

      if (authUser) {
        void fetch('/api/progress', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'imported-score',
            title: activeExam.examName || selectedExamName,
            score: res.score,
            maxScore: res.maxMarks,
            correct: res.correct,
            wrong: res.wrong,
            skipped: res.skipped,
            accuracy: res.accuracy
          })
        }).then(() => onScoreSaved?.()).catch(() => {})
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'स्कोर गणना में त्रुटि हुई।')
    }
  }

  function downloadCsv() {
    if (!result) return
    const rows = [
      ['Q.No', 'Correct', 'Your Answer', 'Status', 'Marks'],
      ...result.details.map(d => [d.questionNo, d.correctAnswer, d.candidateAnswer || '--', d.status, String(d.marks)])
    ]
    const csv = rows.map(r => r.join(",")).join("\r\n")
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(exam.examName || 'ExamGati').replace(/\s+/g, '_')}_Score.csv`
    a.click()
  }

  return (
    <div className="eg-container">
      <div className="eg-card" style={{ marginBottom: 18 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '1.3rem' }}>
          {hi ? 'स्कोर कैलकुलेटर (URL और PDF)' : 'Score Calculator (URL & PDF)'}
        </h2>

        <div className="eg-tabs">
          <button type="button" className={`eg-tab ${mode === 'html-link' ? 'active' : ''}`} onClick={() => { setMode('html-link'); setNeedSecondPdf(false) }}>
            {hi ? 'Response Sheet URL' : 'Response Sheet URL'}
          </button>
          <button type="button" className={`eg-tab ${mode === 'pdf-upload' ? 'active' : ''}`} onClick={() => setMode('pdf-upload')}>
            {hi ? 'PDF / HTML अपलोड' : 'PDF Upload'}
          </button>
        </div>

        <div className="eg-grid-4" style={{ marginBottom: 14 }}>
          <div>
            <label className="eg-label">{hi ? 'परीक्षा का नाम' : 'Exam Name'}</label>
            <input className="eg-input" value={exam.examName || ''} onChange={e => setExam({ ...exam, examName: e.target.value })} placeholder="RRB NTPC / SSC CGL" />
          </div>
          <div>
            <label className="eg-label">{hi ? 'शिफ्ट' : 'Shift'}</label>
            <input className="eg-input" value={exam.shift || ''} onChange={e => setExam({ ...exam, shift: e.target.value })} placeholder="Shift 1" />
          </div>
          <div>
            <label className="eg-label">{hi ? 'सही अंक (+)' : 'Positive (+)'}</label>
            <input className="eg-input" type="number" step="0.25" value={positive} onChange={e => setPositive(Number(e.target.value))} />
          </div>
          <div>
            <label className="eg-label">{hi ? 'नेगेटिव (-)' : 'Negative (-)'}</label>
            <input className="eg-input" type="number" step="0.01" value={negative} onChange={e => setNegative(Number(e.target.value))} />
          </div>
        </div>

        {mode === 'html-link' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <input
              className="eg-input"
              style={{ flex: '1 1 300px' }}
              type="url"
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              placeholder="https://cdn.digialm.com//per/g27/pub/..."
            />
            <button type="button" className="eg-btn-accent" disabled={loading} onClick={() => void handleFetchUrl()}>
              {loading ? (hi ? 'गणना हो रही है...' : 'Calculating...') : (hi ? 'स्कोर निकालें' : 'Calculate Score')}
            </button>
          </div>
        )}

        {mode === 'pdf-upload' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="eg-label">{hi ? 'Answer Key / Response Sheet (PDF या HTML चुनें)' : 'Select Answer Key / Response Sheet (PDF or HTML)'}</label>
              <input type="file" accept=".pdf,.html,.htm" onChange={e => void handlePrimaryPdfOrHtml(e.target.files?.[0])} />
            </div>

            {needSecondPdf && (
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--primary-soft)' }}>
                <label className="eg-label">
                  {hi
                    ? 'पहली PDF में केवल एक भाग मिला — अब दूसरी (Answer Key या Response) PDF अपलोड करें:'
                    : 'Upload supporting Answer Key or Response PDF to complete matching:'}
                </label>
                <input type="file" accept=".pdf" onChange={e => void handleSupportingPdf(e.target.files?.[0])} />
              </div>
            )}
          </div>
        )}

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 14, fontSize: '0.82rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={e => setConsentChecked(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span>
            {hi
              ? 'मैं स्कोर प्रोसेसिंग और अनाम (बिना व्यक्तिगत जानकारी) प्रश्नों को PYQ Question Bank में जोड़ने की अनुमति देता/देती हूँ।'
              : 'I authorize score processing and contributing anonymized question text to the ExamGati Question Bank.'}
          </span>
        </label>

        {error && (
          <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: 'var(--danger-soft)', color: 'var(--danger)', fontWeight: 600 }}>
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="eg-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <span className="eg-badge auto">{exam.examName || selectedExamName}</span>
              <h3 style={{ margin: '6px 0 0', fontSize: '1.2rem' }}>{hi ? 'आपका स्कोर कार्ड' : 'Your Score Card'}</h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {extractedQuestions.length > 0 && (
                <button
                  type="button"
                  className="eg-btn-accent"
                  onClick={() => onPlayExtractedMock(`${exam.examName || selectedExamName} (${exam.shift || 'PYQ'})`, extractedQuestions)}
                >
                  {hi ? '▶ इसी पेपर का लाइव मॉक दें' : '▶ Play This Paper as Live Mock'}
                </button>
              )}
              <button type="button" className="eg-btn-outline" onClick={downloadCsv}>
                CSV
              </button>
            </div>
          </div>

          {saveBanner && (
            <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--success-soft)', color: 'var(--success)', fontWeight: 600, fontSize: '0.88rem' }}>
              ✓ {saveBanner}
            
        <p style={{ marginTop: 14, padding: '10px 12px', borderRadius: 8, background: 'var(--surface-alt)', border: '1px dashed var(--border)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
        {hi
          ? 'नोट: यह स्कोर गणना और अनुमानित रैंक केवल आपके द्वारा दर्ज किए गए उत्तरों एवं ExamGati पर उपलब्ध डेटा पर आधारित है। यह आधिकारिक परिणाम (Official Result) नहीं है; अंतिम अंक, नॉर्मलाइजेशन (Normalization) एवं कट-ऑफ केवल संबंधित भर्ती बोर्ड (SSC / RRB / IBPS) द्वारा जारी आधिकारिक परिणाम के आधार पर ही मान्य होंगे।'
          : 'Note: This score calculation and estimated rank are indicative and based solely on your submitted response data. This is not an official result; final marks, normalization, and cut-offs are governed strictly by the official recruiting board (SSC / RRB / IBPS).'}
      </p>
      </div>
          )}

          <div className="eg-kpi-grid">
            <div className="eg-kpi">
              <div className="eg-kpi-val" style={{ color: 'var(--primary)' }}>{result.score} / {result.maxMarks}</div>
              <div className="eg-kpi-lbl">{hi ? 'कुल स्कोर' : 'Final Score'}</div>
            </div>
            <div className="eg-kpi">
              <div className="eg-kpi-val" style={{ color: 'var(--success)' }}>{result.correct}</div>
              <div className="eg-kpi-lbl">{hi ? 'सही' : 'Correct'}</div>
            </div>
            <div className="eg-kpi">
              <div className="eg-kpi-val" style={{ color: 'var(--danger)' }}>{result.wrong}</div>
              <div className="eg-kpi-lbl">{hi ? 'गलत' : 'Wrong'}</div>
            </div>
            <div className="eg-kpi">
              <div className="eg-kpi-val">{result.skipped}</div>
              <div className="eg-kpi-lbl">{hi ? 'छोड़े गए' : 'Skipped'}</div>
            </div>
            <div className="eg-kpi">
              <div className="eg-kpi-val" style={{ color: 'var(--accent)' }}>{result.accuracy}%</div>
              <div className="eg-kpi-lbl">{hi ? 'एक्यूरेसी' : 'Accuracy'}</div>
            </div>
          </div>

          <div className="eg-table-wrap">
            <table className="eg-table">
              <thead>
                <tr>
                  <th>Q.No</th>
                  <th>{hi ? 'सही उत्तर' : 'Correct'}</th>
                  <th>{hi ? 'आपका उत्तर' : 'Your Answer'}</th>
                  <th>{hi ? 'स्थिति' : 'Status'}</th>
                  <th>{hi ? 'अंक' : 'Marks'}</th>
                </tr>
              </thead>
              <tbody>
                {result.details.map(row => (
                  <tr key={row.questionNo}>
                    <td><strong>{row.questionNo}</strong></td>
                    <td>{row.correctAnswer}</td>
                    <td>{row.candidateAnswer || '--'}</td>
                    <td>
                      <span
                        className="eg-badge"
                        style={{
                          background: row.status === 'correct' ? 'var(--success-soft)' : row.status === 'wrong' ? 'var(--danger-soft)' : 'var(--surface-alt)',
                          color: row.status === 'correct' ? 'var(--success)' : row.status === 'wrong' ? 'var(--danger)' : 'var(--text-muted)'
                        }}
                      >
                        {row.status.toUpperCase()}
                      </span>
                    </td>
                    <td>{row.marks > 0 ? `+${row.marks}` : row.marks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
    </div>
  )
}