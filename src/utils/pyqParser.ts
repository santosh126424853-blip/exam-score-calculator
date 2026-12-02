export interface ParsedPyqQuestion {
  qNo: number
  questionId?: string
  subject: string
  questionText: string
  hasDiagram: boolean
  options: { A: string; B: string; C: string; D: string }
  correctAnswer: 'A' | 'B' | 'C' | 'D'
  chosenAnswer?: 'A' | 'B' | 'C' | 'D' | ''
}

export interface ParsedShiftPaper {
  id: string
  examName: string
  shiftLabel: string
  examDate: string
  expectedCount: number
  extractedCount: number
  missingCount: number
  watermark: 'ExamGati'
  questions: ParsedPyqQuestion[]
}

const ARCHIVE_KEY = 'eg_verified_pyq_archive_v1'

export function cleanThirdPartyBranding(rawText: string): string {
  return String(rawText || '')
    .replace(/https?:\/\/[^\s]+/gi, '')
    .replace(/adda\s*247|testbook|oliveboard|gradeup|byju'?s|utkarsh|rojgar\s*with\s*ankit|exampur|kd\s*campus|careerwill/gi, '')
    .replace(/download\s*(our)?\s*app|join\s*telegram|subscribe\s*youtube|page\s*\d+\s*of\s*\d+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function parseResponseSheetOrPdfText(
  rawInput: string,
  meta: { examName: string; shiftLabel?: string; examDate?: string; expectedTotal?: number }
): ParsedShiftPaper {
  const cleaned = cleanThirdPartyBranding(rawInput)
  const expectedCount = meta.expectedTotal || (cleaned.match(/Q\.\s*120\b|Question\s*120\b/i) ? 120 : 100)

  // Split reliably by Question Number markers (Q.1, Q.2 ... Q.120 or Question ID)
  const blocks = cleaned.split(/(?=\bQ\.?\s*\d{1,3}\b|\bQuestion\s*(?:No\.?)?\s*\d{1,3}\b)/i).filter(b => b.trim().length > 8)
  const questions: ParsedPyqQuestion[] = []

  blocks.forEach((blk, idx) => {
    const numMatch = blk.match(/(?:Q\.?|Question\s*(?:No\.?)?)\s*(\d{1,3})/i)
    const qNo = numMatch ? Number(numMatch[1]) : idx + 1
    if (qNo < 1 || qNo > 200) return

    const idMatch = blk.match(/Question\s*ID\s*:?\s*(\d{6,14})/i)
    const hasDiagram = /<img|figure|diagram|mirror\s*image|paper\s*folding|venn|graph/i.test(blk)

    const optAMatch = blk.match(/(?:A\.|\(A\)|1\.)\s*([^\n]+?)(?=(?:B\.|\(B\)|2\.|Ans|$))/i)
    const optBMatch = blk.match(/(?:B\.|\(B\)|2\.)\s*([^\n]+?)(?=(?:C\.|\(C\)|3\.|Ans|$))/i)
    const optCMatch = blk.match(/(?:C\.|\(C\)|3\.)\s*([^\n]+?)(?=(?:D\.|\(D\)|4\.|Ans|$))/i)
    const optDMatch = blk.match(/(?:D\.|\(D\)|4\.)\s*([^\n]+?)(?=(?:Ans|Correct|Chosen|Status|$))/i)

    const ansMatch = blk.match(/(?:Correct\s*Option|Ans(?:wer)?|Right\s*Ans)\s*:?\s*([A-D1-4])/i)
    const chosenMatch = blk.match(/(?:Chosen\s*Option|Your\s*Ans)\s*:?\s*([A-D1-4])/i)

    const mapLetter = (v?: string): 'A' | 'B' | 'C' | 'D' => {
      const u = String(v || 'A').toUpperCase()
      if (u === '2' || u === 'B') return 'B'
      if (u === '3' || u === 'C') return 'C'
      if (u === '4' || u === 'D') return 'D'
      return 'A'
    }

    const qBody = blk
      .replace(/^(?:Q\.?|Question\s*(?:No\.?)?)\s*\d{1,3}[\).:\-]?\s*/i, '')
      .split(/(?:A\.|\(A\)|1\.)/)[0]
      .trim()

    questions.push({
      qNo,
      questionId: idMatch?.[1],
      subject: /math|ratio|profit|percent|algebra|triangle/i.test(qBody)
        ? 'Mathematics'
        : /series|coding|syllogism|mirror|blood/i.test(qBody)
          ? 'Reasoning'
          : 'General Awareness',
      questionText: qBody || (hasDiagram ? `[Diagram / Image-Based Question #${qNo}]` : `Question #${qNo}`),
      hasDiagram,
      options: {
        A: (optAMatch?.[1] || (hasDiagram ? '[Option A Diagram]' : 'Option A')).trim(),
        B: (optBMatch?.[1] || (hasDiagram ? '[Option B Diagram]' : 'Option B')).trim(),
        C: (optCMatch?.[1] || (hasDiagram ? '[Option C Diagram]' : 'Option C')).trim(),
        D: (optDMatch?.[1] || (hasDiagram ? '[Option D Diagram]' : 'Option D')).trim()
      },
      correctAnswer: mapLetter(ansMatch?.[1]),
      chosenAnswer: chosenMatch?.[1] ? mapLetter(chosenMatch[1]) : ''
    })
  })

  const uniqueByNo = Array.from(new Map(questions.map(q => [q.qNo, q])).values()).sort((a, b) => a.qNo - b.qNo)
  const finalExpected = Math.max(expectedCount, uniqueByNo.length)

  return {
    id: `${meta.examName.toLowerCase().replace(/\s+/g, '-')}-${(meta.examDate || '2026').replace(/[^0-9]/g, '')}-${Date.now().toString().slice(-4)}`,
    examName: meta.examName,
    shiftLabel: meta.shiftLabel || 'Official Shift Paper',
    examDate: meta.examDate || new Date().toISOString().slice(0, 10),
    expectedCount: finalExpected,
    extractedCount: uniqueByNo.length,
    missingCount: Math.max(0, finalExpected - uniqueByNo.length),
    watermark: 'ExamGati',
    questions: uniqueByNo
  }
}

export function getArchivedPyqPapers(): ParsedShiftPaper[] {
  try {
    return JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]')
  } catch {
    return []
  }
}

export function savePaperToPyqArchive(paper: ParsedShiftPaper) {
  try {
    const existing = getArchivedPyqPapers()
    const deduped = existing.filter(p => !(p.examName === paper.examName && p.examDate === paper.examDate && p.shiftLabel === paper.shiftLabel))
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify([paper, ...deduped]))
  } catch {}
}
