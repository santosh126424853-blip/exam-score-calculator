import React from 'react'
import type { AuthUser, Page } from '../types'

interface NavbarProps {
  page: Page
  onNavigate: (page: Page) => void
  hi: boolean
  onToggleLang: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  selectedExamName?: string
  authUser: AuthUser | null
}

export const Navbar: React.FC<NavbarProps> = ({
  page,
  onNavigate,
  hi,
  onToggleLang,
  theme,
  onToggleTheme,
  authUser
}) => {
  const navItems: { id: Page; labelEn: string; labelHi: string }[] = [
    { id: 'home', labelEn: 'Home', labelHi: 'होम (Home)' },
    { id: 'score', labelEn: 'Score Calculator', labelHi: 'स्कोर कैलकुलेटर (Score)' },
    { id: 'tests', labelEn: 'Mock Tests', labelHi: 'मॉक टेस्ट (Mocks)' },
    { id: 'papers', labelEn: 'PYQ Papers', labelHi: 'PYQ पेपर्स' },
    { id: 'current', labelEn: 'Current Affairs', labelHi: 'करंट अफेयर्स (CA)' }
  ]

  const userLabel = authUser
    ? (authUser.email ? authUser.email.split('@')[0] : authUser.phone || 'Account')
    : (hi ? 'लॉगिन (Login)' : 'Login')

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
      <div className="eg-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 10, paddingBottom: 10, flexWrap: 'wrap' }}>
        <div
          onClick={() => onNavigate('home')}
          style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 900, fontSize: '1.15rem', letterSpacing: '-0.02em' }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'var(--accent)', color: '#fff', fontSize: '0.9rem' }}>
            EG
          </span>
          <span>ExamGati</span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {navItems.map(item => {
            const active = page === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                style={{
                  padding: '6px 11px',
                  borderRadius: 8,
                  border: active ? '1px solid var(--accent)' : '1px solid transparent',
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? '#fff' : 'var(--text)',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {hi ? item.labelHi : item.labelEn}
              </button>
            )
          })}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={onToggleLang}
            title={hi ? 'Switch to English' : 'हिन्दी में बदलें'}
            style={{ padding: '5px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer' }}
          >
            {hi ? 'English' : 'हिन्दी'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Theme"
            style={{ padding: '5px 9px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.82rem', cursor: 'pointer' }}
          >
            {theme === 'dark' ? '☀️' : '☾'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="eg-btn-primary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            {userLabel}
          </button>
        </div>
      </div>
    </header>
  )
}
