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
  const [notifOpen, setNotifOpen] = useState(false)
  const [latestSets, setLatestSets] = useState<Array<{ id: string; examName: string; examYear: number; shift: string; questionCount: number; publishedAt: string }>>([])
  const [lastSeenAt, setLastSeenAt] = useState<string>(() => localStorage.getItem('eg_notif_seen') || '')
  useEffect(() => {
    fetch('/api/auto-mock').then(r => r.ok ? r.json() : null).then((d: any) => { if (Array.isArray(d?.latestSets)) setLatestSets(d.latestSets) }).catch(() => {})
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

  const unreadSets = latestSets.filter(s => !lastSeenAt || new Date(s.publishedAt).getTime() > new Date(lastSeenAt).getTime())
  function openNotifications() {
    setNotifOpen(v => !v)
    const nowIso = new Date().toISOString()
    setLastSeenAt(nowIso)
    localStorage.setItem('eg_notif_seen', nowIso)
  }
  function handlePlayExtractedMock(title: string, rawQuestions: ExtractedPaperQuestion[]) {
    if (!authUser) { setPage('account'); return; }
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
        selectedExamName={selectedExamName}
        authUser={authUser}
      />

      
      <div style={{ display: 'flex', justifyContent: 'flex-end', maxWidth: 1180, margin: '8px auto 0', padding: '0 16px', position: 'relative' }}>
        <button type="button" className="eg-icon-btn" onClick={openNotifications} title="Practice Set Alerts" style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 5, width: "auto", padding: "6px 11px", fontSize: "0.82rem", fontWeight: 700 }}>
          🔔 <span>{hi ? "अपडेट्स" : "Updates"}</span>
          {unreadSets.length > 0 && (
            <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--accent)', color: '#fff', fontSize: '0.68rem', fontWeight: 800, borderRadius: 999, padding: '1px 5px' }}>
              {unreadSets.length}
            </span>
          )}
        </button>
        {notifOpen && (
          <div style={{ position: 'absolute', right: 16, top: 44, width: 290, maxWidth: '88vw', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 14, boxShadow: '0 14px 34px rgba(15,23,42,0.16)', padding: 12, zIndex: 120 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong style={{ fontSize: '0.86rem' }}>{hi ? 'नए प्रैक्टिस सेट अपडेट' : 'New Practice Set Alerts'}</strong>
              <button type="button" onClick={() => setNotifOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
            {latestSets.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>{hi ? 'अभी कोई नया सेट नहीं जुड़ा है।' : 'No new practice sets yet.'}</p>
            ) : (
              <div style={{ display: 'grid', gap: 8, maxHeight: 240, overflowY: 'auto' }}>
                {latestSets.map(item => (
                  <div key={item.id} style={{ padding: 8, borderRadius: 10, background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--accent)', fontWeight: 700 }}>{item.shift ? 'REAL PYQ' : 'MODEL SET'} · {item.questionCount} Qs</div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', margin: '3px 0 6px' }}>{item.examName} ({item.examYear})</div>
                    <button type="button" className="eg-btn-primary" style={{ padding: '5px 10px', fontSize: '0.76rem', width: '100%' }} onClick={() => { setNotifOpen(false); if (!authUser) { setPage('account'); return } setPage('papers') }}>
                      {hi ? 'प्रैक्टिस शुरू करें →' : 'Start Practice →'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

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
            onStartExamMock={subj => { if (!authUser) { setPage('account'); return; }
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

        {page === 'papers' && !authUser && (
          <div className="eg-container" style={{ maxWidth: 480 }}>
            <div className="eg-card" style={{ textAlign: 'center' }}>
              <span className="eg-badge accent" style={{ margin: '0 auto 10px' }}>MEMBER ACCESS ONLY</span>
              <h2 style={{ margin: '0 0 8px' }}>{hi ? 'मॉक टेस्ट और PYQ के लिए लॉगिन करें' : 'Sign in to Access Mock Tests & PYQs'}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 18 }}>
                {hi ? 'स्कोर कैलकुलेटर और डेली क्विज़ फ्री हैं, लेकिन लाइव मॉक टेस्ट और PYQ पेपर देने के लिए लॉगिन आवश्यक है।' : 'Score Calculator & Daily Quiz are free, but live Mock Tests & PYQ Papers require signing in.'}
              </p>
              <button type="button" className="eg-btn-primary" style={{ width: '100%' }} onClick={() => setPage('account')}>
                {hi ? 'अभी लॉगिन करें →' : 'Sign In Now →'}
              </button>
            </div>
          </div>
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

        {page === 'papers' && authUser && (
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
