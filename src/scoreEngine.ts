export type AnswerSource = 'answer-key' | 'response-sheet'

export interface ExamIdentity {
  examName?: string
  examDate?: string
  shift?: string
  set?: string
}

export interface AnswerRow {
  questionNo: string | number
  questionId?: string
  answer?: string | null
}

export interface AnswerDocument {
  source: AnswerSource
  exam: ExamIdentity
  answers: AnswerRow[]
}

export interface ScoreSettings {
  marksPerCorrect: number
  negativeMarksPerWrong: number
}

export type QuestionStatus = 'correct' | 'wrong' | 'skipped'

export interface QuestionResult {
  questionNo: string
  questionId?: string
  correctAnswer: string
  candidateAnswer: string | null
  status: QuestionStatus
  marks: number
}

export interface ScoreResult {
  totalQuestions: number
  attempted: number
  correct: number
  wrong: number
  skipped: number
  score: number
  maxMarks: number
  accuracy: number
  percentage: number
  details: QuestionResult[]
  warnings: string[]
}

function cleanText(value?: string | null): string {
  return (value ?? '')
    .normalize('NFKC')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
}

function normalizeQuestionNo(value: string | number): string {
  const text = cleanText(String(value))
  if (!text) throw new Error('प्रश्न नंबर खाली नहीं हो सकता।')
  if (/^\d+$/.test(text)) return String(Number(text))
  return text
}

function normalizeDate(value?: string): string {
  const text = cleanText(value)
  const match = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/)
  if (match) {
    return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  }
  return text
}

function normalizeAnswer(value?: string | null): string | null {
  const answer = cleanText(value)
  if (!answer || ['-', '--', 'NA', 'N/A', 'NOT ANSWERED', 'UNANSWERED', 'NOT ATTEMPTED'].includes(answer)) {
    return null
  }
  return answer.replace(/^OPTION\s+/, '').replace(/^CHOICE\s+/, '')
}

function validateDocument(document: AnswerDocument, expectedSource: AnswerSource): void {
  if (document.source !== expectedSource) {
    throw new Error(`गलत डेटा प्रकार: ${expectedSource} अपेक्षित है।`)
  }
  if (!Array.isArray(document.answers) || document.answers.length === 0) {
    throw new Error('फाइल में कोई प्रश्न नहीं मिला।')
  }

  const questionNumbers = new Set<string>()
  const questionIds = new Set<string>()

  for (const row of document.answers) {
    const questionNo = normalizeQuestionNo(row.questionNo)
    if (questionNumbers.has(questionNo)) {
      throw new Error(`प्रश्न नंबर ${questionNo} दो बार मिला है। डेटा की जाँच करें।`)
    }
    questionNumbers.add(questionNo)

    if (row.questionId?.trim()) {
      const id = cleanText(row.questionId)
      if (questionIds.has(id)) throw new Error(`Question ID ${id} दो बार मिला है।`)
      questionIds.add(id)
    }
  }
}

function validateExamIdentity(key: ExamIdentity, response: ExamIdentity): string[] {
  const warnings: string[] = []
  const fields: Array<keyof ExamIdentity> = ['examName', 'examDate', 'shift', 'set']

  for (const field of fields) {
    const keyValue = field === 'examDate' ? normalizeDate(key.examDate) : cleanText(key[field])
    const responseValue = field === 'examDate' ? normalizeDate(response.examDate) : cleanText(response[field])

    if (keyValue && responseValue && keyValue !== responseValue) {
      const labels: Record<keyof ExamIdentity, string> = {
        examName: 'परीक्षा का नाम',
        examDate: 'परीक्षा की तारीख',
        shift: 'Shift',
        set: 'Set'
      }
      throw new Error(`${labels[field]} दोनों फाइलों में अलग है। कृपया सही फाइलें चुनें।`)
    }

    if ((keyValue && !responseValue) || (!keyValue && responseValue)) {
      warnings.push(`${field} की जानकारी केवल एक स्रोत में उपलब्ध है। परीक्षा की पहचान सत्यापित करें।`)
    }
  }
  return warnings
}

export function calculateExamScore(
  keyDocument: AnswerDocument,
  responseDocument: AnswerDocument,
  settings: ScoreSettings
): ScoreResult {
  validateDocument(keyDocument, 'answer-key')
  validateDocument(responseDocument, 'response-sheet')

  if (!Number.isFinite(settings.marksPerCorrect) || settings.marksPerCorrect <= 0) {
    throw new Error('सही उत्तर के अंक शून्य से अधिक होने चाहिए।')
  }
  if (!Number.isFinite(settings.negativeMarksPerWrong) || settings.negativeMarksPerWrong < 0) {
    throw new Error('Negative Marks शून्य या उससे अधिक होने चाहिए।')
  }

  const warnings = validateExamIdentity(keyDocument.exam, responseDocument.exam)
  const keyRows = keyDocument.answers
  const responseRows = responseDocument.answers

  const keyValues = keyRows.map(row => normalizeAnswer(row.answer)).filter((value): value is string => value !== null)
  const responseValues = responseRows.map(row => normalizeAnswer(row.answer)).filter((value): value is string => value !== null)
  const keyUsesLetters = keyValues.length > 0 && keyValues.every(value => /^[A-D]$/.test(value))
  const keyUsesNumbers = keyValues.length > 0 && keyValues.every(value => /^[1-4]$/.test(value))
  const responseUsesLetters = responseValues.length > 0 && responseValues.every(value => /^[A-D]$/.test(value))
  const responseUsesNumbers = responseValues.length > 0 && responseValues.every(value => /^[1-4]$/.test(value))
  if ((keyUsesLetters && responseUsesNumbers) || (keyUsesNumbers && responseUsesLetters)) {
    throw new Error('Answer Key और Response Sheet में विकल्पों का प्रारूप अलग है (A-D बनाम 1-4)। स्कोर निकालने से पहले Preview में Candidate Answers को सही विकल्प-लेबल में बदलें। सिस्टम अपने-आप 1=A, 2=B मानकर गलत स्कोर नहीं देगा।')
  }

  const allKeyIds = keyRows.every(row => Boolean(row.questionId?.trim()))
  const allResponseIds = responseRows.every(row => Boolean(row.questionId?.trim()))
  const useQuestionId = allKeyIds && allResponseIds

  if (!useQuestionId) {
    warnings.push('सभी प्रश्नों में दोनों तरफ Question ID उपलब्ध नहीं है। मिलान प्रश्न नंबर के आधार पर किया गया है।')
  }

  const responseMap = new Map<string, AnswerRow>()
  for (const row of responseRows) {
    const mapKey = useQuestionId
      ? cleanText(row.questionId)
      : normalizeQuestionNo(row.questionNo)
    if (responseMap.has(mapKey)) throw new Error(`Response Sheet में मिलान पहचान ${mapKey} दो बार मिली।`)
    responseMap.set(mapKey, row)
  }

  const matchedResponseKeys = new Set<string>()
  if (useQuestionId) {
    for (const row of keyRows) {
      const id = cleanText(row.questionId)
      if (responseMap.has(id)) matchedResponseKeys.add(id)
    }
    if (matchedResponseKeys.size === 0) {
      throw new Error('दोनों फाइलों के Question ID आपस में नहीं मिले। संभव है कि परीक्षा, Shift या Set अलग हो। स्कोर नहीं निकाला गया।')
    }
    if (matchedResponseKeys.size < Math.min(keyRows.length, responseRows.length)) {
      warnings.push('कुछ Question ID दूसरी फाइल में नहीं मिले। उन प्रश्नों को छोड़ा हुआ माना जा सकता है; परिणाम जाँचकर ही स्वीकार करें।')
    }
  }

  let correct = 0
  let wrong = 0
  let skipped = 0
  let score = 0
  const details: QuestionResult[] = []

  for (const keyRow of keyRows) {
    const matchKey = useQuestionId
      ? cleanText(keyRow.questionId)
      : normalizeQuestionNo(keyRow.questionNo)
    const responseRow = responseMap.get(matchKey)
    const correctAnswer = normalizeAnswer(keyRow.answer)

    if (!correctAnswer) {
      throw new Error(`Answer Key में प्रश्न ${keyRow.questionNo} का सही उत्तर उपलब्ध नहीं है।`)
    }

    const candidateAnswer = normalizeAnswer(responseRow?.answer)
    let status: QuestionStatus
    let marks: number

    if (!responseRow || candidateAnswer === null) {
      status = 'skipped'
      marks = 0
      skipped++
    } else if (candidateAnswer === correctAnswer) {
      status = 'correct'
      marks = settings.marksPerCorrect
      correct++
    } else {
      status = 'wrong'
      marks = -settings.negativeMarksPerWrong
      wrong++
    }

    score += marks
    details.push({
      questionNo: String(keyRow.questionNo),
      questionId: keyRow.questionId,
      correctAnswer,
      candidateAnswer,
      status,
      marks
    })
  }

  const matchedCount = useQuestionId
    ? matchedResponseKeys.size
    : keyRows.filter(row => responseMap.has(normalizeQuestionNo(row.questionNo))).length
  const extraResponses = Math.max(0, responseRows.length - matchedCount)
  if (extraResponses > 0) {
    warnings.push(`${extraResponses} अतिरिक्त Response Sheet प्रश्न Answer Key में नहीं मिले।`)
  }
  if (keyRows.length !== responseRows.length) {
    warnings.push(`Answer Key में ${keyRows.length} और Response Sheet में ${responseRows.length} रिकॉर्ड हैं। प्रश्नों की संख्या जाँच लें।`)
  }

  const totalQuestions = keyRows.length
  const attempted = correct + wrong
  const maxMarks = totalQuestions * settings.marksPerCorrect

  return {
    totalQuestions,
    attempted,
    correct,
    wrong,
    skipped,
    score: Number(score.toFixed(2)),
    maxMarks: Number(maxMarks.toFixed(2)),
    accuracy: attempted ? Number(((correct / attempted) * 100).toFixed(2)) : 0,
    percentage: maxMarks ? Number(((score / maxMarks) * 100).toFixed(2)) : 0,
    details,
    warnings
  }
}
