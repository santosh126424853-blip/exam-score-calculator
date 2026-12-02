import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { AnswerRow, ExamIdentity } from './scoreEngine'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

export interface ParsedQuestion {
  questionNo: string
  questionId?: string
  stem: string
  options: Record<string, string>
  correctAnswer: string
  section?: string
}

export interface ParsedExamText {
  exam: ExamIdentity
  answerKey: AnswerRow[]
  responses: AnswerRow[]
  questions?: ParsedQuestion[]
  warnings: string[]
  markingScheme?: { marksPerCorrect: number; negativeMarksPerWrong: number }
}

function cleanLine(value: string): string {
  return value.replace(/\u00a0/g, ' ').replace(/[\t ]+/g, ' ').trim()
}

function normalizeHeader(value: string): string {
  return cleanLine(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function optionValue(value: string): string | null {
  const text = cleanLine(value).toUpperCase()
  if (!text || /^(NOT ANSWERED|UNANSWERED|NOT ATTEMPTED|NA|N\/A|-)$/i.test(text)) return null
  const explicit = text.match(/(?:OPTION|CHOICE)\s*[:#-]?\s*([A-D1-4])/i)
  if (explicit) return explicit[1].toUpperCase()
  const simple = text.match(/^([A-D1-4])(?:\s|[.)-]|$)/)
  return simple ? simple[1].toUpperCase() : text.slice(0, 80)
}

function uniqueRows(rows: AnswerRow[]): AnswerRow[] {
  const map = new Map<string, AnswerRow>()
  for (const row of rows) {
    const key = String(row.questionNo).trim()
    if (key && !map.has(key)) map.set(key, row)
  }
  return [...map.values()].sort((a, b) => {
    const an = Number(a.questionNo)
    const bn = Number(b.questionNo)
    return Number.isFinite(an) && Number.isFinite(bn) ? an - bn : String(a.questionNo).localeCompare(String(b.questionNo))
  })
}

export function extractExamIdentity(text: string): ExamIdentity {
  const lines = text.split(/\r?\n/)
  const joined = lines.slice(0, 80).join('\n')
  const read = (patterns: RegExp[]): string | undefined => {
    for (const pattern of patterns) {
      const match = joined.match(pattern)
      if (match?.[1]?.trim()) return cleanLine(match[1]).replace(/[|]+$/, '').trim()
    }
    return undefined
  }

  const examName = read([
    /^\s*(?:Subject\s*Name|Subject|Exam\s*Name| परीक्षा\s*का\s*नाम)\s*[:\t ]+(.+)$/im,
    /^\s*(?:Test\s*Name)\s*[:\t ]+(.+)$/im
  ])
  const examDate = read([
    /^\s*(?:Test\s*Date|Subject\s*Time|Exam\s*Date|Date\s*of\s*Exam| परीक्षा\s*दिनांक)\s*[:\t ]+(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4}).*$/im
  ])
  const subjectName = examName || ''
  const inferredShiftAndSet = subjectName.match(/\bS(?:HIFT)?\s*([A-Z0-9]+)\s+([A-Z0-9]+)\s*$/i)
  const shift = read([/^\s*(?:Shift|Session|Test\s*Time)\s*[:#-]?\s*(.+)$/im]) || (inferredShiftAndSet ? `Shift ${inferredShiftAndSet[1]}` : undefined)
  const set = read([/^\s*(?:Paper\s*Set|Question\s*Paper\s*Set|Set)\s*[:#-]?\s*([A-Z0-9]+).*$/im]) || inferredShiftAndSet?.[2]

  return { examName, examDate, shift, set }
}

function parseLabeledRows(text: string): { answerKey: AnswerRow[]; responses: AnswerRow[]; inferredNumbers: boolean } {
  const lines = text.split(/\r?\n/).map(cleanLine).filter(Boolean)
  const records: Array<{ questionNo?: string; questionId?: string; correct?: string | null; chosen?: string | null }> = []
  let current: { questionNo?: string; questionId?: string; correct?: string | null; chosen?: string | null } | null = null
  let inferredNumbers = false

  const flush = () => {
    if (current && (current.questionNo || current.questionId || current.correct !== undefined || current.chosen !== undefined)) {
      if (!current.questionNo) inferredNumbers = true
      records.push({ ...current, questionNo: current.questionNo || String(records.length + 1) })
    }
    current = null
  }

  for (const line of lines) {
    let match = line.match(/\b(?:question\s*(?:number|no\.?|#)|q\s*\.?)\s*[:#-]?\s*(\d{1,4})\b/i)
    if (match) {
      if (current?.questionNo) flush()
      if (!current) current = {}
      current.questionNo = match[1]
    }

    match = line.match(/\b(?:question\s*id|qid)\s*[:#-]?\s*([A-Z0-9_-]{4,})/i)
    if (match) {
      if (current?.questionId) flush()
      if (!current) current = {}
      current.questionId = match[1]
    }

    if (!current) continue

    match = line.match(/\b(?:correct\s*(?:option|answer)|official\s*answer)\s*[:#-]?\s*(.+)$/i)
    if (match) current.correct = optionValue(match[1])

    match = line.match(/\b(?:chosen|selected|your|candidate|marked|response)\s*(?:option|answer)?\s*[:#-]?\s*(.+)$/i)
    if (match) current.chosen = optionValue(match[1])

    // Some response reports show a simple answer label on its own line.
    if (/^(?:NOT ANSWERED|UNANSWERED|NOT ATTEMPTED)$/i.test(line) && !current.chosen) {
      current.chosen = null
    }
  }
  flush()

  const answerKey = uniqueRows(records.filter(r => r.correct).map(r => ({
    questionNo: r.questionNo!, questionId: r.questionId, answer: r.correct
  })))
  const responses = uniqueRows(records.filter(r => r.chosen !== undefined).map(r => ({
    questionNo: r.questionNo!, questionId: r.questionId, answer: r.chosen
  })))
  return { answerKey, responses, inferredNumbers }
}

export function parseAnswerKeyText(text: string): ParsedExamText {
  const answerRows: AnswerRow[] = []
  const lines = text.split(/\r?\n/).map(cleanLine).filter(Boolean)

  for (const line of lines) {
    // Western Railway / DigiAlm key template: Q.No  Question ID  B  CORRECT OPTION
    let match = line.match(/^\s*(\d{1,4})\s+(\d{5,})\s+([A-D])\s+CORRECT\s+OPTION\s*$/i)
    if (match) {
      answerRows.push({ questionNo: match[1], questionId: match[2], answer: match[3].toUpperCase() })
      continue
    }

    match = line.match(/^\s*(\d{1,4})\s+([A-D1-4])\s+(?:CORRECT\s+OPTION|CORRECT\s+ANSWER)\s*$/i)
    if (match) {
      answerRows.push({ questionNo: match[1], answer: match[2].toUpperCase() })
    }
  }

  const labeled = parseLabeledRows(text)
  const merged = uniqueRows([...answerRows, ...labeled.answerKey])
  const warnings: string[] = []
  if (labeled.inferredNumbers && answerRows.length === 0) warnings.push('कुछ प्रश्न नंबर फाइल में स्पष्ट नहीं थे; क्रम के आधार पर अस्थायी नंबर दिए गए हैं। स्कोर से पहले Preview जाँचें।')
  if (merged.length === 0) warnings.push('इस PDF में पहचाने जाने योग्य Answer Key rows नहीं मिलीं। PDF का टेक्स्ट Preview करें या उत्तर Manual दर्ज करें।')
  if (merged.length > 0 && merged.length < 5) warnings.push('बहुत कम Answer Key rows पहचानी गईं। स्कोर निकालने से पहले सभी प्रश्न जाँचें।')

  return { exam: extractExamIdentity(text), answerKey: merged, responses: labeled.responses, warnings }
}

export function parseResponseText(text: string): ParsedExamText {
  const labeled = parseLabeledRows(text)
  const warnings: string[] = []
  if (labeled.inferredNumbers) warnings.push('कुछ प्रश्न नंबर स्पष्ट नहीं थे; फाइल के क्रम के आधार पर अस्थायी नंबर दिए गए हैं। Preview जाँचें।')
  if (labeled.responses.length === 0) {
    warnings.push('आपके चुने हुए उत्तर पहचान में नहीं आए। इस Response Sheet का प्रारूप अभी स्वतः समर्थित नहीं है।')
  }
  if (labeled.answerKey.length > 0) {
    warnings.push('इस Response Sheet में Correct Answer भी मिला है। उसे अलग Answer Key के रूप में Preview में दिखाया गया है।')
  }
  return {
    exam: extractExamIdentity(text),
    answerKey: labeled.answerKey,
    responses: labeled.responses,
    warnings
  }
}

export function parseCombinedText(text: string): ParsedExamText {
  const keyResult = parseAnswerKeyText(text)
  const responseResult = parseResponseText(text)
  const labeled = parseLabeledRows(text)
  const answerKey = keyResult.answerKey.length ? keyResult.answerKey : labeled.answerKey
  const responses = responseResult.responses.length ? responseResult.responses : labeled.responses
  const warnings = [...keyResult.warnings, ...responseResult.warnings]
  if (labeled.inferredNumbers) warnings.push('कुछ प्रश्न नंबर स्पष्ट नहीं थे; फाइल के क्रम से अस्थायी नंबर दिए गए हैं। Preview जाँचें।')
  if (!answerKey.length || !responses.length) {
    warnings.push('Combined PDF से Answer Key और Candidate Response दोनों स्पष्ट रूप से नहीं निकले। डेटा को अनुमान से नहीं भरा गया।')
  }
  return { exam: extractExamIdentity(text), answerKey, responses, warnings: [...new Set(warnings)] }
}

function readDigiAlmTableValue(table: Element | null, label: string): string | undefined {
  if (!table) return undefined
  const target = normalizeHeader(label)
  const cells = Array.from(table.querySelectorAll('td, th'))
  for (let index = 0; index < cells.length - 1; index++) {
    const key = normalizeHeader(cells[index].textContent || '')
    if (key === target) return cleanLine(cells[index + 1].textContent || '') || undefined
  }
  return undefined
}

function readDigiAlmIdentity(doc: Document, plainText: string): ExamIdentity {
  let examName: string | undefined
  let examDate: string | undefined
  let shift: string | undefined

  for (const table of Array.from(doc.querySelectorAll('table'))) {
    examName ||= readDigiAlmTableValue(table, 'Subject')
    examDate ||= readDigiAlmTableValue(table, 'Test Date')
    shift ||= readDigiAlmTableValue(table, 'Test Time')
    if (examName && examDate && shift) break
  }

  const fallback = extractExamIdentity(plainText)
  return {
    examName: examName || fallback.examName,
    examDate: examDate || fallback.examDate,
    shift: shift || fallback.shift,
    set: fallback.set
  }
}

function readDigiAlmMarkingScheme(plainText: string): ParsedExamText['markingScheme'] {
  const text = cleanLine(plainText).replace(/\s+/g, ' ')
  const positiveMatch = text.match(/Correct\s+Answer\s+will\s+carry\s+(\d+(?:\.\d+)?)\s+marks?\s+per\s+Question/i)
  const negativeFraction = text.match(/Incorrect\s+Answer\s+will\s+carry\s+(\d+)\s*\/\s*(\d+)\s+Negative\s+marks?\s+per\s+Question/i)
  const negativeDecimal = text.match(/Incorrect\s+Answer\s+will\s+carry\s+(\d+(?:\.\d+)?)\s+Negative\s+marks?\s+per\s+Question/i)

  if (!positiveMatch && !negativeFraction && !negativeDecimal) return undefined
  const marksPerCorrect = positiveMatch ? Number(positiveMatch[1]) : 1
  let negativeMarksPerWrong = 0
  if (negativeFraction) {
    const denominator = Number(negativeFraction[2])
    negativeMarksPerWrong = denominator > 0 ? Number(negativeFraction[1]) / denominator : 0
  } else if (negativeDecimal) {
    negativeMarksPerWrong = Number(negativeDecimal[1])
  }

  if (!Number.isFinite(marksPerCorrect) || marksPerCorrect <= 0 || !Number.isFinite(negativeMarksPerWrong) || negativeMarksPerWrong < 0) return undefined
  return { marksPerCorrect, negativeMarksPerWrong }
}

function parseDigiAlmQuestionRows(doc: Document): { answerKey: AnswerRow[]; responses: AnswerRow[]; questions: ParsedQuestion[]; warnings: string[] } | null {
  const questionTables = Array.from(doc.querySelectorAll('table.questionRowTbl'))
  if (!questionTables.length) return null

  const answerKey: AnswerRow[] = []
  const responses: AnswerRow[] = []
  const questions: ParsedQuestion[] = []
  const warnings: string[] = []
  const seenQuestionNumbers = new Set<string>()
  const seenQuestionIds = new Set<string>()

  for (const questionTable of questionTables) {
    const questionLabel = Array.from(questionTable.querySelectorAll('td, th'))
      .map(cell => cleanLine(cell.textContent || ''))
      .find(value => /^Q\s*\.?\s*\d{1,4}$/i.test(value))
    const questionMatch = questionLabel?.match(/^Q\s*\.?\s*(\d{1,4})$/i)
    if (!questionMatch) continue
    const questionNo = String(Number(questionMatch[1]))

    const rowContainer = questionTable.closest('td.rw') || questionTable.parentElement
    const metadataTable = rowContainer?.querySelector('table.menu-tbl') || null
    const questionId = readDigiAlmTableValue(metadataTable, 'Question ID')
    const chosenRaw = readDigiAlmTableValue(metadataTable, 'Chosen Option')
    const chosenText = cleanLine(chosenRaw || '').toUpperCase()
    const chosenOption = /^(?:--|-|NOT ANSWERED|UNANSWERED|NOT ATTEMPTED)$/.test(chosenText)
      ? null
      : (/^[1-4]$/.test(chosenText) ? chosenText : null)

    const correctOptions = Array.from(questionTable.querySelectorAll('td.rightAns'))
      .map(cell => cleanLine(cell.textContent || '').match(/^([1-4])\s*[.)]/)?.[1])
      .filter((value): value is string => Boolean(value))

    if (seenQuestionNumbers.has(questionNo)) {
      warnings.push(`प्रश्न नंबर ${questionNo} HTML में एक से अधिक बार मिला; दोहराए गए रिकॉर्ड को छोड़ दिया गया।`)
      continue
    }
    seenQuestionNumbers.add(questionNo)

    if (!questionId) warnings.push(`प्रश्न ${questionNo} का Question ID नहीं मिला।`)
    else if (seenQuestionIds.has(questionId)) warnings.push(`Question ID ${questionId} दोहराया गया है।`)
    else seenQuestionIds.add(questionId)

    if (correctOptions.length !== 1) {
      warnings.push(`प्रश्न ${questionNo} में एक स्पष्ट हरा Correct Option नहीं मिला; इसे स्कोरिंग से रोका गया।`)
      continue
    }

    answerKey.push({ questionNo, questionId, answer: correctOptions[0] })
    // Keep every question in the response array; null means not answered.
    responses.push({ questionNo, questionId, answer: chosenOption })

    const numberCell = Array.from(questionTable.querySelectorAll('td,th')).find(cell => /^Q\s*\.?\s*\d{1,4}$/i.test(cleanLine(cell.textContent || '')))
    const stemCell = numberCell?.nextElementSibling
    const stem = cleanLine(stemCell?.textContent || '')
    const optionCells = Array.from(questionTable.querySelectorAll('td.rightAns, td.wrngAns'))
    const options: Record<string, string> = {}
    for (const cell of optionCells) {
      const text = cleanLine(cell.textContent || '')
      const optionMatch = text.match(/^([1-4])\s*[.)-]\s*(.+)$/)
      if (optionMatch) options[optionMatch[1]] = cleanLine(optionMatch[2])
    }
    const section = cleanLine(questionTable.closest('.section-cntnr')?.querySelector('.section-lbl')?.textContent || '').replace(/^Section\s*:/i, '').trim() || undefined
    if (stem && Object.keys(options).length === 4) {
      questions.push({ questionNo, questionId, stem, options, correctAnswer: correctOptions[0], section })
    } else {
      warnings.push(`प्रश्न ${questionNo} का पूरा प्रश्न-पाठ या चारों विकल्प नहीं मिले; इसे Question Bank में शामिल नहीं किया गया।`)
    }
  }

  if (answerKey.length !== questionTables.length) {
    warnings.push(`${questionTables.length} प्रश्न तालिकाओं में से ${answerKey.length} प्रश्नों के सही उत्तर स्पष्ट रूप से पहचाने गए। स्कोर से पहले Preview जाँचें।`)
  }
  if (responses.length && responses.some(row => !row.questionId)) {
    warnings.push('कुछ प्रश्नों में Question ID नहीं मिला; Answer Key और Response का मिलान प्रश्न नंबर से होगा।')
  }

  return { answerKey, responses, questions, warnings }
}

export function parseHtmlResponseText(html: string): ParsedExamText {
  const warnings: string[] = []
  let plainText = html
  let doc: Document | null = null

  if (typeof DOMParser !== 'undefined') {
    doc = new DOMParser().parseFromString(html, 'text/html')
    plainText = doc.body?.innerText || doc.body?.textContent || html
  } else {
    plainText = html
      .replace(/<\/(?:tr|p|div|li|h[1-6])\s*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
  }

  const digiAlm = doc ? parseDigiAlmQuestionRows(doc) : null
  if (digiAlm) {
    const exam = readDigiAlmIdentity(doc!, plainText)
    const markingScheme = readDigiAlmMarkingScheme(plainText)
    if (!markingScheme) warnings.push('HTML में Marking Scheme स्पष्ट नहीं मिली। सही और Negative Marks परीक्षा के अनुसार जाँचें।')
    warnings.push('DigiAlm प्रश्न तालिकाओं, Green Correct Option और Chosen Option से उत्तर निकाले गए हैं। स्कोर से पहले Preview जाँचें।')
    return {
      exam,
      answerKey: uniqueRows(digiAlm.answerKey),
      responses: uniqueRows(digiAlm.responses),
      questions: digiAlm.questions,
      markingScheme,
      warnings: [...new Set([...warnings, ...digiAlm.warnings])]
    }
  }

  // Generic HTML table fallback for other publicly readable formats.
  let tableRows: AnswerRow[] = []
  let tableKeyRows: AnswerRow[] = []

  if (doc) {
    for (const table of Array.from(doc.querySelectorAll('table'))) {
      const rows = Array.from(table.querySelectorAll('tr'))
      if (rows.length < 2) continue
      const headerCells = Array.from(rows[0].querySelectorAll('th,td')).map(cell => normalizeHeader(cell.textContent || ''))
      const findColumn = (test: (header: string) => boolean) => headerCells.findIndex(test)
      const qIndex = findColumn(h => (h.includes('question') && (h.includes('number') || h.includes('no') || h === 'question')) || h === 'qno' || h === 'q no')
      const idIndex = findColumn(h => h.includes('question id') || h === 'qid')
      const chosenIndex = findColumn(h => (h.includes('chosen') || h.includes('selected') || h.includes('your') || h.includes('candidate') || h.includes('response')) && (h.includes('option') || h.includes('answer')))
      const correctIndex = findColumn(h => h.includes('correct') && (h.includes('option') || h.includes('answer')))
      if (qIndex < 0 || (chosenIndex < 0 && correctIndex < 0)) continue

      for (const tr of rows.slice(1)) {
        const cells = Array.from(tr.querySelectorAll('th,td')).map(cell => cleanLine(cell.textContent || ''))
        const questionNo = cells[qIndex]?.match(/\d{1,4}/)?.[0]
        if (!questionNo) continue
        const questionId = idIndex >= 0 ? cells[idIndex] : undefined
        if (chosenIndex >= 0) tableRows.push({ questionNo, questionId, answer: optionValue(cells[chosenIndex] || '') })
        if (correctIndex >= 0) tableKeyRows.push({ questionNo, questionId, answer: optionValue(cells[correctIndex] || '') })
      }
      if (tableRows.length || tableKeyRows.length) break
    }
  }

  const fallback = parseResponseText(plainText)
  const responses = uniqueRows(tableRows.length ? tableRows : fallback.responses)
  const answerKey = uniqueRows(tableKeyRows.length ? tableKeyRows : fallback.answerKey)
  if (!responses.length) warnings.push('HTML में पहचाने जाने योग्य Candidate Response नहीं मिला। संभव है कि पोर्टल JavaScript/Login के बाद ही उत्तर दिखाता हो।')
  if (!answerKey.length) warnings.push('HTML में Official Correct Answer नहीं मिला। अलग Official Answer Key की जरूरत होगी।')
  return {
    exam: extractExamIdentity(plainText),
    answerKey,
    responses,
    questions: [],
    warnings: [...warnings, ...(responses.length ? [] : fallback.warnings)]
  }
}

export async function extractPdfText(file: File): Promise<string> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!isPdf) throw new Error('कृपया PDF फाइल ही अपलोड करें।')
  if (file.size > 40 * 1024 * 1024) throw new Error('PDF 40 MB से बड़ी है। कृपया छोटी फाइल अपलोड करें।')
  if (file.size === 0) throw new Error('चुनी गई PDF खाली है।')

  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await pdfjsLib.getDocument({ data }).promise
  const pages: string[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const fragments: string[] = []
    let previousY: number | null = null

    for (const item of content.items) {
      if (!('str' in item)) continue
      const y = item.transform?.[5]
      if (previousY !== null && typeof y === 'number') {
        fragments.push(Math.abs(y - previousY) > 2.5 ? '\n' : ' ')
      } else if (fragments.length > 0) {
        fragments.push(' ')
      }
      fragments.push(item.str)
      if (typeof y === 'number') previousY = y
    }

    const pageText = fragments.join('').replace(/[ \t]+\n/g, '\n')
    pages.push(`--- Page ${pageNumber} ---\n${pageText}`)
  }

  const fullText = pages.join('\n\n')
  if (!fullText.replace(/--- Page \d+ ---/g, '').trim()) {
    throw new Error('इस PDF में पढ़ने योग्य टेक्स्ट नहीं मिला। यह स्कैन की हुई PDF हो सकती है; अभी OCR उपलब्ध नहीं है।')
  }
  return fullText
}

export function parseCoachingPyqPdf(text: string): { exam: ExamIdentity; questions: ParsedQuestion[]; answerKey: AnswerRow[] } {
  const exam = extractExamIdentity(text);
  const blocks = text.split(/(?=\n\s*Q\.\s*\d+\b)/i);
  const questions: ParsedQuestion[] = [];
  const answerKey: AnswerRow[] = [];
  for (const block of blocks) {
    const qMatch = block.match(/^\s*Q\.\s*(\d+)\s*([\s\S]+?)(?=\n\s*(?:[✔✓✗✘X×☑☐]\s*)?[A-D]\s*[.)])/i);
    if (!qMatch) continue;
    const questionNo = qMatch[1];
    const stem = cleanLine(qMatch[2].replace(/\bAns\b/gi, ' '));
    const options: Record<string, string> = {};
    let correctAnswer = '';
    for (const line of block.split(/\r?\n/)) {
      const om = line.match(/^\s*([✔✓✗✘X×☑☐])?\s*([A-D])\s*[.)]\s*(.+)$/i);
      if (om) {
        const letter = om[2].toUpperCase();
        options[letter] = cleanLine(om[3]);
        if (/[✔✓]/.test(om[1] || '')) correctAnswer = letter;
      }
    }
    if (stem && ['A', 'B', 'C', 'D'].every(k => options[k])) {
      const ans = correctAnswer || 'A';
      questions.push({ questionNo, stem, options, correctAnswer: ans });
      answerKey.push({ questionNo, answer: ans });
    }
  }
  return { exam, questions, answerKey };
}

export function isTimeSensitiveCurrentAffair(text: string): { isOutdatedCa: boolean; detectedYear?: string } {
  const yearMatch = String(text || '').match(/\b(201[89]|202[0-5])\b/);
  return yearMatch ? { isOutdatedCa: true, detectedYear: yearMatch[1] } : { isOutdatedCa: false };
}
