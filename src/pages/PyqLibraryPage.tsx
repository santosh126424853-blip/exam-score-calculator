import React, { useEffect, useState } from 'react'
import { EXAM_GROUPS, type ExamGroup } from '../contentData'
import type { ExtractedPaperQuestion, PublishedPaper } from '../types'

interface PyqLibraryPageProps {
  hi: boolean
  selectedExamName: string
  onPlayPaperMock: (title: string, questions: ExtractedPaperQuestion[]) => void
}

export const PyqLibraryPage: React.FC<PyqLibraryPageProps> = ({
  hi,
  selectedExamName,
  onPlayPaperMock
}) => {
  const [filterExam, setFilterExam] = useState(selectedExamName)
  const [papers, setPapers] = useState<PublishedPaper[]>([])
  const [loading, setLoading] = useState(false)
  const [busyPaperId, setBusyPaperId] = useState('')

  useEffect(() => { setFilterExam(selectedExamName) }, [selectedExamName])

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/auto-mock?exam=${encodeURIComponent(filterExam)}`, { credentials: 'same-origin' })
      .then(r => r.json())
      .then((data: { papers?: PublishedPaper[] }) => {
        if (active) setPapers(Array.isArray(data.papers) ? data.papers : [])
      })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [filterExam])

  async function launchPyqMock(paper: PublishedPaper) {
    setBusyPaperId(paper.id)
    try {
      const res = await fetch(`/api/papers/${encodeURIComponent(paper.id)}`, { credentials: 'same-origin' })
      const data = (await res.json()) as {
        questions?: Array<{ questionNo: string; questionText: string; options: Record<string, string>; correctAnswer: string }>
      }
      if (data.questions?.length) {
        onPlayPaperMock(
          `${paper.examName} ${paper.examYear || ''} ${paper.shift || ''}`.trim(),
          data.questions.map(q => ({
            questionNo: q.questionNo,
            stem: q.questionText,
            options: q.options,
            correctAnswer: q.correctAnswer
          }))
        )
      }
    } finally {
      setBusyPaperId('')
    }
  }

  const allExamNames = EXAM_GROUPS.flatMap((g: { id: ExamGroup; exams: string[] }) => g.exams)

  return (
    <div className="eg-container">
      <div className="eg-card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <span className="eg-badge auto" style={{ marginBottom: 6 }}>
              {hi ? 'परीक्षा अनुसार ऑटो-ऑर्गनाइज्ड फाइलें' : 'Auto-Organized Exam-Wise Files'}
            </span>
            <div style={{ marginBottom: 8 }}><span className="eg-badge">ORIGINAL PYQ ARCHIVE</span></div>
      <h2 style={{ margin: 0, fontSize: '1.3rem' }}>
              {hi ? 'Previous Year Question Papers और मॉक' : 'Previous Year Question Papers & Mocks'}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <select className="eg-select" value={filterExam} onChange={e => setFilterExam(e.target.value)}>
              <option value="">{hi ? 'सभी परीक्षाएँ' : 'All Exams'}</option>
              {allExamNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="eg-card">{hi ? 'PYQ फाइलें लोड हो रही हैं...' : 'Loading PYQ files...'}</div>
      ) : papers.length === 0 ? (
        <div className="eg-card">
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            {hi
              ? 'इस परीक्षा के लिए अभी कोई PYQ फाइल उपलब्ध नहीं है। Score Calculator में कोई भी Answer Key URL या PDF अपलोड करते ही वह ऑटोमैटिक यहाँ जुड़ जाएगी।'
              : 'No PYQ files for this exam yet. Upload any Answer Key URL or PDF in Score Calculator to auto-generate an exam-wise PYQ file here.'}
          </p>
        </div>
      ) : (
        <div className="eg-grid-2">
          {papers.map(paper => (
            <div key={paper.id} className="eg-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <span className="eg-badge" style={{ marginBottom: 6 }}>
                  {paper.examName} {paper.examYear ? `· ${paper.examYear}` : ''}
                </span>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>
                  {paper.shift || (hi ? 'पूर्ण शिफ्ट पेपर' : 'Full Shift Paper')}
                </h3>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {paper.questionCount} {hi ? 'प्रश्न' : 'Questions'}
                </span>
              </div>
              <button
                type="button"
                className="eg-btn-accent"
                disabled={busyPaperId === paper.id}
                onClick={() => void launchPyqMock(paper)}
              >
                {busyPaperId === paper.id ? '...' : (hi ? '▶ मॉक दें' : '▶ Start Mock')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
