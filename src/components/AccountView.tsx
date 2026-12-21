import { CheckCircle2, LockKeyhole, LogOut, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { User } from 'firebase/auth'
import { signOut, updatePassword } from 'firebase/auth'
import type { Profile } from '../lib/firebase'
import { auth, deleteAccount as deleteOwnAccount, saveProfile } from '../lib/firebase'

type Props = { user: User; profile: Profile; recovery: boolean; onRefresh: () => Promise<void> }

export default function AccountView({ user, profile, recovery, onRefresh }: Props) {
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const zones = useMemo(() => {
    const supported = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []
    return Array.from(new Set([deviceZone, profile.time_zone, 'UTC', ...supported])).sort()
  }, [deviceZone, profile.time_zone])
  const [name, setName] = useState(profile.display_name)
  const [mode, setMode] = useState<'auto' | 'manual'>(profile.time_zone_mode)
  const [zone, setZone] = useState(profile.time_zone)
  const [newPassword, setNewPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [showDelete, setShowDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setName(profile.display_name)
    setMode(profile.time_zone_mode)
    setZone(profile.time_zone)
  }, [profile])

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      await saveProfile(user.uid, name, mode === 'auto' ? deviceZone : zone, mode)
      await onRefresh()
      setMessage('Account settings saved.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save settings') }
    finally { setBusy(false) }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      await updatePassword(user, newPassword)
      setNewPassword('')
      setMessage('Password updated.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update password') }
    finally { setBusy(false) }
  }

  async function deleteAccount() {
    if (deleteConfirm !== 'DELETE' || !user.email) return
    setBusy(true); setError('')
    try {
      await deleteOwnAccount(user.uid, deletePassword)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete account') }
    finally { setBusy(false) }
  }

  return (
    <section className="screen account-screen">
      <div className="account-head"><h1>Account</h1><p>Your space, your progress.</p></div>
      <div className="account-avatar" aria-hidden="true">{(profile.display_name || user.email || 'J').charAt(0).toUpperCase()}</div>
      <div className="account-identity"><strong>{profile.display_name || 'Your account'}</strong><span>{user.email}</span></div>
      <div className="sync-banner"><CheckCircle2 size={21} /><div><strong>Saved to your account</strong><span>Your habits follow you across devices.</span></div></div>
      {recovery ? <div className="recovery-banner"><LockKeyhole size={21} /><span>Choose a new password below to finish resetting it.</span></div> : null}
      <form className="account-section form-stack" onSubmit={saveSettings}>
        <h2>Profile & time zone</h2>
        <label className="field"><span>Display name</span><input value={name} onChange={event => setName(event.target.value)} maxLength={80} placeholder="Your name" /></label>
        <label className="switch-row"><span><strong>Follow this device</strong><small>Current time zone: {deviceZone.replaceAll('_', ' ')}</small></span><input type="checkbox" checked={mode === 'auto'} onChange={event => setMode(event.target.checked ? 'auto' : 'manual')} /></label>
        {mode === 'manual' ? <label className="field"><span>Time zone</span><select value={zone} onChange={event => setZone(event.target.value)}>{zones.map(item => <option value={item} key={item}>{item.replaceAll('_', ' ')}</option>)}</select></label> : null}
        <p className="setting-note">A day ends at midnight in your selected time zone. Existing dates stay where they are.</p>
        <button type="submit" className="outline-button" disabled={busy}>Save settings</button>
      </form>
      <form className="account-section form-stack" onSubmit={changePassword}>
        <h2>Password</h2>
        <label className="field"><span>New password</span><input type="password" autoComplete="new-password" minLength={6} value={newPassword} onChange={event => setNewPassword(event.target.value)} placeholder="At least 6 characters" required /></label>
        <button type="submit" className="outline-button" disabled={busy}>Change password</button>
      </form>
      {message ? <p role="status" className="form-message">{message}</p> : null}
      {error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}
      <div className="account-actions"><button type="button" onClick={() => signOut(auth)}><LogOut size={19} /> Sign out</button><button type="button" className="danger-text-button" onClick={() => setShowDelete(true)}><Trash2 size={19} /> Delete account</button></div>
      {showDelete ? <div className="modal-backdrop"><div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 id="delete-title">Delete your account?</h2><p>This permanently removes your habits and progress from Journey. This cannot be undone.</p><label className="field"><span>Your password</span><input type="password" autoComplete="current-password" value={deletePassword} onChange={event => setDeletePassword(event.target.value)} /></label><label className="field"><span>Type DELETE to confirm</span><input value={deleteConfirm} onChange={event => setDeleteConfirm(event.target.value)} /></label>{error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}<div className="dialog-actions"><button className="outline-button" type="button" onClick={() => { setShowDelete(false); setError('') }} disabled={busy}>Cancel</button><button className="danger-button" type="button" onClick={deleteAccount} disabled={busy || deleteConfirm !== 'DELETE' || !deletePassword}>Delete account</button></div></div></div> : null}
    </section>
  )
}
