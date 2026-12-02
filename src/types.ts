import type { Difficulty, PracticeSubject } from './contentData'

export type Page = 'home' | 'score' | 'tests' | 'papers' | 'current' | 'account' | 'admin' | 'terms' | 'privacy'
export type InputMode = 'html-link' | 'pdf-upload'

export interface AuthUser {
  id: string
  email?: string | null
  phone?: string | null
  authProvider?: string
  isAdmin: boolean
}

export interface CurrentAffairItem {
  id: string
  title: string
  summary?: string
  url: string
  source: string
  publishedAt?: string
  category?: string
  importanceScore?: number
  oneLinerHi?: string | null
  oneLinerEn?: string | null
  monthKey?: string
}

export interface PublishedPaper {
  id: string
  examName: string
  examYear?: number | null
  shift?: string
  questionCount: number
  publishedAt: string
}

export interface OfficialNotice {
  id: string
  examName: string
  portalUrl: string
  headline: string
  publishedAt: string
}

export interface ExtractedPaperQuestion {
  questionNo: string
  questionId?: string
  stem: string
  options: Record<string, string>
  correctAnswer: string
  section?: string
}

export interface ApprovedBankQuestion {
  id: string
  examName: string
  questionNo: string
  questionText: string
  questionHi: string
  questionEn: string
  optionsHi: Record<string, string>
  optionsEn: Record<string, string>
  correctAnswer: string
  explanationHi?: string
  explanationEn?: string
  subject: PracticeSubject
  topic: string
  difficulty: Difficulty
}
