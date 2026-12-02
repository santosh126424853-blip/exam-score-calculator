import React, { useEffect, useRef, useState } from 'react'
import { getAllExamBlueprints } from '../data/syllabusBlueprint'
import type { ExamGroup } from '../contentData'
import type { AuthUser, Page } from '../types'

interface NavbarProps {
  page: Page
  onNavigate: (page: Page) => void
  hi: boolean
  onToggleLang: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  selectedExamGroup?: ExamGroup
  selectedExamName?: string
  onSelectExam?: (group: ExamGroup, examName: string) => void
  authUser: AuthUser | null
}

export const Navbar: React.FC<NavbarProps> = ({
  page,
  onNavigate,
  hi,
  onToggleLang,
  theme,
  onToggleTheme,
  selectedExamGroup = 'SSC',
  selectedExamName = 'SSC CGL',
  onSelectExam,
  authUser
}) => {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<ExamGroup>(selectedExamGroup)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const blueprints = getAllExamBlueprints()

  const categories: { id: ExamGroup; labelHi: string; labelEn: string }[] = [
    { id: 'SSC', labelHi: 'SSC परीक्षाएँ', labelEn: 'SSC Exams' },
    { id: 'Railway', labelHi: 'रेलवे (Non-Tech)', labelEn: 'Railway Exams' },
    { id: 'Banking', labelHi: 'बैंकिंग (Banking)', labelEn: 'Banking Exams' },
    { id: 'Police', labelHi: 'पुलिस भर्ती (Police)', labelEn: 'Police Exams' }
  ]

  useEffect(() => {
    setActiveCategory(selectedExamGroup)
  }, [selectedExamGroup])

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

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

  const subExams = blueprints.filter(b => b.group === activeCategory)

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
      <div className="eg-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 9, paddingBottom: 9, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            onClick={() => onNavigate('home')}
            style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', fontWeight: 900, fontSize: '1.12rem', letterSpacing: '-0.02em' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'var(--accent)', color: '#fff', fontSize: '0.88rem' }}>
              EG
            </span>
            <span>ExamGati</span>
          </div>

          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setMenuOpen(o => !o)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 11px',
                borderRadius: 8,
                border: '1px solid var(--accent)',
                background: 'rgba(37, 99, 235, 0.08)',
                color: 'var(--accent)',
                fontSize: '0.8rem',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              <span>{selectedExamName}</span>
              <span style={{ fontSize: '0.7rem' }}>▾</span>
            </button>

            {menuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  width: 310,
                  maxWidth: '90vw',
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  boxShadow: '0 10px 28px rgba(0,0,0,0.16)',
                  padding: 10,
                  zIndex: 60
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>
                  {hi ? '1. श्रेणी चुनें (Category)' : '1. Select Category'}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 10 }}>
                  {categories.map(cat => {
                    const isCat = activeCategory === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 7,
                          border: '1px solid var(--border)',
                          background: isCat ? 'var(--accent)' : 'var(--surface-alt)',
                          color: isCat ? '#fff' : 'var(--text)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        {hi ? cat.labelHi : cat.labelEn}
                      </button>
                    )
                  })}
                </div>

                <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>
                  {hi ? '2. परीक्षा चुनें (Sub-Option)' : '2. Select Exam'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {subExams.map(ex => {
                    const isSub = selectedExamName === ex.name
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          onSelectExam?.(activeCategory, ex.name)
                          setMenuOpen(false)
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 999,
                          border: isSub ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                          background: isSub ? 'rgba(37, 99, 235, 0.12)' : 'var(--surface-alt)',
                          color: isSub ? 'var(--accent)' : 'var(--text)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {ex.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          {navItems.map(item => {
            const active = page === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: active ? '1px solid var(--accent)' : '1px solid transparent',
                  background: active ? 'var(--accent)' : 'transparent',
                  color: active ? '#fff' : 'var(--text)',
                  fontSize: '0.81rem',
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
            style={{ padding: '5px 9px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer' }}
          >
            {hi ? 'English' : 'हिन्दी'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            title="Toggle Theme"
            style={{ padding: '5px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-alt)', color: 'var(--text)', fontSize: '0.8rem', cursor: 'pointer' }}
          >
            {theme === 'dark' ? '☀️' : '☾'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="eg-btn-primary"
            style={{ padding: '6px 11px', fontSize: '0.79rem' }}
          >
            {userLabel}
          </button>
        </div>
      </div>
    </header>
  )
}
