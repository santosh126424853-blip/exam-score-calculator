import React, { useState } from 'react'
import type { StoredAttempt } from '../storage'
import type { AuthUser } from '../types'

interface AccountPageProps {
  hi: boolean
  authUser: AuthUser | null
  attempts: StoredAttempt[]
  onAuthSuccess: (user: AuthUser) => void
  onLogout: () => void
}

export const AccountAndAdminPage: React.FC<AccountPageProps> = ({
  hi,
  authUser,
  attempts,
  onAuthSuccess,
  onLogout
}) => {
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function sendOtp(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    try {
      const res = await fetch('/api/auth/phone/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, termsAccepted: true })
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setMsg(data.error || 'OTP भेजा नहीं जा सका।')
      } else {
        setOtpSent(true)
        setMsg(data.message || (hi ? 'OTP आपके मोबाइल पर भेज दिया गया है।' : 'OTP sent to your mobile number.'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg('')
    try {
      const res = await fetch('/api/auth/phone/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otp, termsAccepted: true })
      })
      const data = (await res.json()) as { user?: AuthUser; error?: string }
      if (!res.ok || !data.user) {
        setMsg(data.error || 'OTP सत्यापित नहीं हो सका।')
      } else {
        onAuthSuccess(data.user)
      }
    } finally {
      setBusy(false)
    }
  }

  if (!authUser) {
    return (
      <div className="eg-container" style={{ maxWidth: 460 }}>
        <div className="eg-card">
          <h2 style={{ margin: '0 0 6px' }}>{hi ? 'ExamGati में लॉगिन करें' : 'Sign in to ExamGati'}</h2>
          <p style={{ margin: '0 0 16px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            {hi ? 'Google या भारतीय मोबाइल नंबर OTP से तुरंत जुड़ें' : 'Continue with Google or Indian mobile OTP'}
          </p>

          <button
            type="button"
            className="eg-btn-primary"
            style={{ width: '100%', marginBottom: 16 }}
            onClick={() => { window.location.href = '/api/auth/google/start?termsAccepted=1' }}
          >
            {hi ? 'Google से जारी रखें' : 'Continue with Google'}
          </button>

          <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 14 }}>
            — {hi ? 'या मोबाइल OTP' : 'OR MOBILE OTP'} —
          </div>

          {!otpSent ? (
            <form onSubmit={e => void sendOtp(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="eg-label">{hi ? 'मोबाइल नंबर (+91)' : 'Mobile Number (+91)'}</label>
                <input
                  className="eg-input"
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </div>
              {msg && <div style={{ color: 'var(--danger)', fontSize: '0.86rem', fontWeight: 600 }}>{msg}</div>}
              <button type="submit" className="eg-btn-outline" disabled={busy}>
                {busy ? '...' : (hi ? 'OTP भेजें' : 'Send OTP')}
              </button>
            </form>
          ) : (
            <form onSubmit={e => void verifyOtp(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="eg-label">{hi ? 'SMS में आया OTP दर्ज करें' : 'Enter SMS OTP'}</label>
                <input
                  className="eg-input"
                  type="text"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  placeholder="123456"
                />
              </div>
              {msg && <div style={{ color: 'var(--primary)', fontSize: '0.86rem', fontWeight: 600 }}>{msg}</div>}
              <button type="submit" className="eg-btn-accent" disabled={busy}>
                {busy ? '...' : (hi ? 'सत्यापित करें और लॉगिन करें' : 'Verify & Sign In')}
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="eg-container">
      <div className="eg-card" style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <span className="eg-badge auto">{authUser.isAdmin ? 'Admin' : 'Student Account'}</span>
          <h2 style={{ margin: '6px 0 0', fontSize: '1.2rem' }}>{authUser.email || authUser.phone}</h2>
        </div>
        <button type="button" className="eg-btn-outline" onClick={onLogout}>
          {hi ? 'लॉगआउट' : 'Logout'}
        </button>
      </div>

      <div className="eg-card">
        <h3 style={{ margin: '0 0 12px' }}>{hi ? 'आपका स्कोर और मॉक इतिहास' : 'Your Score & Mock History'}</h3>
        {attempts.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            {hi ? 'अभी तक कोई रिकॉर्ड नहीं है। मॉक टेस्ट दें या स्कोर चेक करें।' : 'No saved attempts yet. Take a mock test or check your score.'}
          </p>
        ) : (
          <div className="eg-table-wrap">
            <table className="eg-table">
              <thead>
                <tr>
                  <th>{hi ? 'परीक्षा' : 'Exam / Test'}</th>
                  <th>{hi ? 'स्कोर' : 'Score'}</th>
                  <th>{hi ? 'एक्यूरेसी' : 'Accuracy'}</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map(a => (
                  <tr key={a.id}>
                    <td><strong>{a.title}</strong></td>
                    <td>{a.score} / {a.maxScore}</td>
                    <td>{a.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
