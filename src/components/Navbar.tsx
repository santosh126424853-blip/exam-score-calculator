import React from 'react'
import type { AuthUser, Page } from '../types'

interface NavbarProps {
  page: Page
  onNavigate: (page: Page) => void
  hi: boolean
  onToggleLang: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  selectedExamName: string
  authUser: AuthUser | null
}

export const Navbar: React.FC<NavbarProps> = ({
  page,
  onNavigate,
  hi,
  onToggleLang,
  theme,
  onToggleTheme,
  selectedExamName,
  authUser
}) => {
  const navItems: Array<{ id: Page; labelHi: string; labelEn: string; icon: string }> = [
    { id: 'home', labelHi: 'होम', labelEn: 'Home', icon: '⌂' },
    { id: 'score', labelHi: 'स्कोर कैलकुलेटर', labelEn: 'Score Calculator', icon: '▤' },
    { id: 'tests', labelHi: 'मॉक टेस्ट', labelEn: 'Mock Tests', icon: '◷' },
    { id: 'papers', labelHi: 'PYQ पेपर्स', labelEn: 'PYQ Papers', icon: '▣' },
    { id: 'current', labelHi: 'करंट अफेयर्स', labelEn: 'Current Affairs', icon: '◉' }
  ]

  return (
    <>
      <header className="eg-header no-print">
        <div className="eg-container eg-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="eg-brand" onClick={() => onNavigate('home')}>
              <img src="/examgati-logo.svg" alt="ExamGati" />
            </button>
            <button
              type="button"
              className="eg-exam-pill"
              onClick={() => onNavigate('home')}
              title={hi ? 'मुख्य परीक्षा बदलें' : 'Change Target Exam'}
            >
              <span>{selectedExamName}</span>
              <span>▾</span>
            </button>
          </div>

          <nav className="eg-nav-desktop" aria-label="Primary">
            {navItems.map(item => (
              <button
                key={item.id}
                type="button"
                className={`eg-nav-btn ${page === item.id ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                {hi ? item.labelHi : item.labelEn}
              </button>
            ))}
          </nav>

          <div className="eg-header-actions">
            <button type="button" className="eg-icon-btn" onClick={onToggleLang}>
              {hi ? 'EN' : 'हिन्दी'}
            </button>
            <button type="button" className="eg-icon-btn" onClick={onToggleTheme} aria-label="Theme">
              {theme === 'dark' ? '☀' : '☾'}
            </button>
            <button type="button" className="eg-btn-primary" onClick={() => onNavigate('account')}>
              {authUser ? (hi ? 'अकाउंट' : 'Account') : (hi ? 'लॉगिन' : 'Login')}
            </button>
          </div>
        </div>
      </header>

      <nav className="eg-bottom-nav no-print" aria-label="Mobile Navigation">
        {navItems.map(item => (
          <button
            key={item.id}
            type="button"
            className={`eg-bottom-btn ${page === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="eg-bottom-icon">{item.icon}</span>
            <span>{hi ? item.labelHi.split(' ')[0] : item.labelEn.split(' ')[0]}</span>
          </button>
        ))}
      </nav>
    </>
  )
}
