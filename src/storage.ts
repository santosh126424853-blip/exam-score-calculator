export interface StoredAttempt {
  id: string
  kind: 'mock-test' | 'manual-score' | 'imported-score'
  title: string
  score: number
  maxScore: number
  correct: number
  wrong: number
  skipped: number
  accuracy: number
  createdAt: string
}
