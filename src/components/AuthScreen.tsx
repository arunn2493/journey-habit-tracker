import { useState } from 'react'
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { auth } from '../lib/firebase'
import Brand from './Brand'

export default function AuthScreen() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function signIn() {
    setBusy(true)
    setMessage('')
    try { await signInWithPopup(auth, new GoogleAuthProvider()) }
    catch (cause) {
      const code = (cause as { code?: string }).code
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') setMessage('Sign-in was cancelled. Try again when you’re ready.')
      else if (code === 'auth/account-exists-with-different-credential') setMessage('An older password account uses this email. Your saved habits are still private; contact us for account recovery.')
      else if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') setMessage('Your browser blocked Google sign-in. Open Journey in Safari or Chrome and try again.')
      else setMessage(cause instanceof Error ? cause.message : 'Could not sign in. Please try again.')
    } finally { setBusy(false) }
  }

  return <main className="auth-shell"><div className="auth-panel"><Brand /><h1>Welcome to your journey.</h1><p className="auth-intro">A bright space for the habits you want to keep. Sign in with Google to save your progress across devices.</p><button type="button" className="google-button" onClick={signIn} disabled={busy}><svg viewBox="0 0 48 48" width="21" height="21" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 5.38 6.51 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.76 7.18l7.73 6C44.42 38.03 46.98 31.89 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.6.27-3.14.76-4.59l-7.98-6.2A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"/></svg>{busy ? 'Opening Google…' : 'Continue with Google'}</button>{message ? <p role="alert" className="form-message form-message--error">{message}</p> : null}<p className="auth-note">Your habits and progress stay private to your account.</p></div></main>
}
