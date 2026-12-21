import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { auth } from '../lib/firebase'

type Mode = 'signin' | 'signup' | 'forgot'

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      if (mode === 'signup') {
        const result = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(result.user, { displayName: name.trim() })
        await sendEmailVerification(result.user)
        setMessage('Check your email to verify your account.')
      } else if (mode === 'signin') {
        await signInWithEmailAndPassword(auth, email, password)
      } else {
        await sendPasswordResetEmail(auth, email)
        setMessage('If this email has an account, a password reset link is on its way.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-art" aria-hidden="true"><img src="/journey-island.png" alt="" /></div>
      <div className="auth-panel">
        <div className="wordmark">Journey<span className="wordmark-swish" /></div>
        {mode === 'forgot' ? (
          <button className="text-back" onClick={() => { setMode('signin'); setMessage('') }}><ArrowLeft size={20} /> Back to sign in</button>
        ) : null}
        <h1>{mode === 'signin' ? 'Welcome back.' : mode === 'signup' ? 'Start your journey.' : 'Reset your password.'}</h1>
        <p className="auth-intro">{mode === 'signin' ? 'Your small steps add up. Pick up where you left off.' : mode === 'signup' ? 'A bright space for the habits you want to keep.' : 'Enter your email and we’ll send you a link.'}</p>
        {mode !== 'forgot' ? (
          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setMessage('') }}>Sign in</button>
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setMessage('') }}>Create account</button>
          </div>
        ) : null}
        <form onSubmit={submit} className="form-stack">
          {mode === 'signup' ? (
            <label className="field"><span>Name</span><input autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={80} placeholder="Your name" required /></label>
          ) : null}
          <label className="field"><span>Email</span><input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
          {mode !== 'forgot' ? (
            <label className="field"><span>Password</span><span className="password-wrap"><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} minLength={6} placeholder="At least 6 characters" required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button></span></label>
          ) : null}
          {mode === 'signin' ? <button type="button" className="inline-link forgot-link" onClick={() => { setMode('forgot'); setMessage('') }}>Forgot password?</button> : null}
          <button type="submit" className="primary-button" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
          {message ? <p role="status" className="form-message">{message}</p> : null}
        </form>
      </div>
    </main>
  )
}
