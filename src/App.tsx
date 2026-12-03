import { AdminPanelPage } from './pages/AdminPanelPage'
import { LegalPage } from './pages/LegalPage'
import { useEffect, useState } from 'react'
import './App.css'
import { Navbar } from './components/Navbar'
import type { ExamGroup, PracticeQuestion, PracticeSubject } from './contentData'
import { AccountAndAdminPage } from './pages/AccountAndAdminPage'
import { CalculatorPage } from './pages/CalculatorPage'
import { CurrentAffairsPage } from './pages/CurrentAffairsPage'
import { HomePage } from './pages/HomePage'
import { MockTestPage } from './pages/MockTestPage'
import { PyqLibraryPage } from './pages/PyqLibraryPage'
import type { StoredAttempt } from './storage'
import type { AuthUser, ExtractedPaperQuestion, OfficialNotice } from './types'

function mapExtractedToPractice(
  examName: string,
  items: ExtractedPaperQuestion[]
): PracticeQuestion[] {
  return items.map((q, idx) => {
    const cleanOpts: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: q.options.A || q.options['1'] || 'Option A',
      B: q.options.B || q.options['2'] || 'Option B',
      C: q.options.C || q.options['3'] || 'Option C',
      D: q.options.D || q.options['4'] || 'Option D'
    }
    const ansMap: Record<string, 'A' | 'B' | 'C' | 'D'> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', A: 'A', B: 'B', C: 'C', D: 'D' }
    const correct = ansMap[String(q.correctAnswer).trim().toUpperCase()] || 'A'
    return {
      id: `pyq-${idx + 1}-${q.questionNo}`,
      groups: ['Railway', 'SSC', 'Banking', 'Police', 'State'],
      subject: 'General Knowledge',
      topic: q.section || examName,
      difficulty: 'Medium',
      questionHi: q.stem,
      questionEn: q.stem,
      optionsHi: cleanOpts,
      optionsEn: cleanOpts,
      correct,
      explanationHi: '',
      explanationEn: '',
      sourceType: 'original-practice'
    }
  })
}

export function App() {
  const [language, setLanguage] = useState<'HI' | 'EN'>(() => (localStorage.getItem('examgati.language') === 'HI' ? 'HI' : 'EN'))
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('examgati.theme') === 'dark' ? 'dark' : 'light'))
  useEffect(() => {
    fetch('/api/auto-mock').then(r => r.ok ? r.json() : null).catch(() => {})
  }, [])
  const [page, setPage] = useState<any>(() => (window.location.hash === '#/admin' ? 'admin' : 'home'))

  const [selectedExamGroup, setSelectedExamGroup] = useState<ExamGroup>(() => {
    const saved = localStorage.getItem('examgati.examGroup')
    return (['Railway', 'SSC', 'Banking', 'Police', 'State'].includes(saved || '') ? saved : 'Railway') as ExamGroup
  })
  const [selectedExamName, setSelectedExamName] = useState(() => localStorage.getItem('examgati.examName') || 'RRB NTPC')
  const [selectedState, setSelectedState] = useState('Madhya Pradesh')

  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [attempts, setAttempts] = useState<StoredAttempt[]>([])
  const [officialNotices, setOfficialNotices] = useState<OfficialNotice[]>([])

  const [quickCalcUrl, setQuickCalcUrl] = useState('')
  const [mockSubject, setMockSubject] = useState<PracticeSubject | 'All'>('All')
  const [externalMock, setExternalMock] = useState<{ title: string; questions: PracticeQuestion[] } | null>(null)

  const hi = language === 'HI'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('examgati.theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('examgati.language', language)
  }, [language])

  useEffect(() => {
    localStorage.setItem('examgati.examGroup', selectedExamGroup)
    localStorage.setItem('examgati.examName', selectedExamName)
  }, [selectedExamGroup, selectedExamName])

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : { user: null }))
      .then((data: { user?: AuthUser | null }) => {
        if (data.user) {
          setAuthUser(data.user)
          refreshProgress()
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetch(`/api/auto-mock?exam=${encodeURIComponent(selectedExamName)}`)
      .then(r => r.json())
      .then((data: { notices?: OfficialNotice[] }) => {
        if (Array.isArray(data.notices)) setOfficialNotices(data.notices)
      })
      .catch(() => {})
  }, [selectedExamName])

  function refreshProgress() {
    fetch('/api/progress', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : { attempts: [] }))
      .then((data: { attempts?: StoredAttempt[] }) => {
        if (Array.isArray(data.attempts)) setAttempts(data.attempts)
      })
      .catch(() => {})
  }
  function handlePlayExtractedMock(title: string, rawQuestions: ExtractedPaperQuestion[]) {
    
    const converted = mapExtractedToPractice(title, rawQuestions)
    setExternalMock({ title, questions: converted })
    setPage('tests')
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {})
    setAuthUser(null)
    setAttempts([])
    setPage('home')
  }

  return (
    <div className="eg-app">
      <Navbar
        page={page}
        onNavigate={setPage}
        hi={hi}
        onToggleLang={() => setLanguage(prev => (prev === 'HI' ? 'EN' : 'HI'))}
        theme={theme}
        onToggleTheme={() => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'))}
        selectedExamGroup={selectedExamGroup}
        selectedExamName={selectedExamName}
        onSelectExam={(g, name) => {
          setSelectedExamGroup(g)
          setSelectedExamName(name)
        }}
        authUser={authUser}
      />

      <main className="eg-main">
        {page === 'admin' && <AdminPanelPage hi={hi} onBack={() => { window.location.hash = ''; setPage('home') }} />}
      {page === 'home' && (
          <HomePage
            hi={hi}
            selectedExamGroup={selectedExamGroup}
            selectedExamName={selectedExamName}
            selectedState={selectedState}
            onSelectExam={(g, name) => {
              setSelectedExamGroup(g)
              setSelectedExamName(name)
            }}
            onSelectState={setSelectedState}
            onQuickUrlSubmit={url => {
              setQuickCalcUrl(url)
              setPage('score')
            }}
            onStartExamMock={subj => { 
              setMockSubject(subj || 'All')
              setPage('tests')
            }}
            onNavigate={setPage}
            officialNotices={officialNotices}
          />
        )}

        {page === 'score' && (
          <CalculatorPage
            hi={hi}
            authUser={authUser}
            selectedExamName={selectedExamName}
            initialUrl={quickCalcUrl}
            onClearInitialUrl={() => setQuickCalcUrl('')}
            onPlayExtractedMock={handlePlayExtractedMock}
            onScoreSaved={refreshProgress}
          />
        )}

                {page === 'tests' && (
          <MockTestPage
            hi={hi}
            authUser={authUser}
            selectedExamGroup={selectedExamGroup}
            selectedExamName={selectedExamName}
            initialSubject={mockSubject}
            externalMock={externalMock}
            onClearExternalMock={() => setExternalMock(null)}
            onTestSaved={refreshProgress}
          />
        )}

        {page === 'papers' && (
          <PyqLibraryPage
            hi={hi}
            selectedExamName={selectedExamName}
            onPlayPaperMock={handlePlayExtractedMock}
          />
        )}

        {page === 'current' && <CurrentAffairsPage hi={hi} />}
        {(page === 'terms' || page === 'privacy') && <LegalPage hi={hi} doc={page} onBack={() => setPage('home')} />}

        {(page === 'account' || page === 'admin') && (
          <AccountAndAdminPage
            hi={hi}
            authUser={authUser}
            attempts={attempts}
            onAuthSuccess={u => {
              setAuthUser(u)
              refreshProgress()
              setPage('home')
            }}
            onLogout={() => void handleLogout()}
          />
        )}
      </main>

      <footer className="eg-footer no-print">
        <div className="eg-container eg-footer-inner">
          <span><strong>ExamGati</strong> · {hi ? 'तैयारी • अभ्यास • सफलता' : 'Prepare • Practice • Succeed'}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <button type="button" onClick={() => setPage('terms')} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600, padding: 0 }}>{hi ? 'नियम एवं शर्तें (Terms & Rights)' : 'Terms & Rights'}</button>
            <button type="button" onClick={() => setPage('privacy')} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600, padding: 0 }}>{hi ? 'गोपनीयता नीति (Privacy)' : 'Privacy Policy'}</button>
            <span>© {new Date().getFullYear()} ExamGati</span>
          </div>
        </div>
        <div style={{ textAlign: 'center', paddingBottom: 10, fontSize: '0.75rem' }}>
        <button type="button" onClick={() => setPage('admin')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}>
          Founder Admin
        </button>
      </div>
    </footer>
    </div>
  )
}

export default App
