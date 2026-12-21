import { CalendarDays, Layers3, UserRound, House, MailCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { getIdToken, onAuthStateChanged, reload, sendEmailVerification, signOut, type User } from 'firebase/auth'
import AccountView from './components/AccountView'
import AuthScreen from './components/AuthScreen'
import DayDetail from './components/DayDetail'
import HabitsView from './components/HabitsView'
import ProgressView from './components/ProgressView'
import TodayView from './components/TodayView'
import type { Checkin, Habit } from './lib/dates'
import { auth, firebaseReady, loadProfile, loadRecords, saveProfile, setTodayCheckin, type Profile } from './lib/firebase'

type Tab = 'today' | 'progress' | 'habits' | 'account'
const tabs: { id: Tab; title: string; Icon: typeof House }[] = [
  { id: 'today', title: 'Today', Icon: House },
  { id: 'progress', title: 'Progress', Icon: CalendarDays },
  { id: 'habits', title: 'Habits', Icon: Layers3 },
  { id: 'account', title: 'Account', Icon: UserRound },
]

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [verified, setVerified] = useState(false)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [habits, setHabits] = useState<Habit[]>([])
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [today, setToday] = useState('')
  const [tab, setTab] = useState<Tab>('today')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [formRequest, setFormRequest] = useState<'add' | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => onAuthStateChanged(auth, nextUser => {
    setUser(nextUser)
    setVerified(Boolean(nextUser?.emailVerified))
    setAuthReady(true)
    if (!nextUser) { setProfile(null); setHabits([]); setCheckins([]); setToday(''); setTab('today') }
  }), [])

  const refresh = useCallback(async () => {
    if (!user || !verified) return
    const nextProfile = await loadProfile(user.uid)
    const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    if (nextProfile.time_zone_mode === 'auto' && nextProfile.time_zone !== deviceZone) {
      await saveProfile(user.uid, nextProfile.display_name, deviceZone, 'auto')
      nextProfile.time_zone = deviceZone
    }
    const records = await loadRecords(user.uid, nextProfile.time_zone)
    setProfile(nextProfile)
    setHabits(records.habits)
    setCheckins(records.checkins)
    setToday(records.today)
  }, [user, verified])

  useEffect(() => {
    if (!user || !verified) return
    setLoading(true)
    refresh().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load your account')).finally(() => setLoading(false))
  }, [user, verified, refresh])

  useEffect(() => {
    if (!user || !verified) return
    const update = () => { if (document.visibilityState === 'visible') refresh().catch(() => setError('Could not sync your latest progress.')) }
    document.addEventListener('visibilitychange', update)
    const timer = window.setInterval(update, 60_000)
    return () => { document.removeEventListener('visibilitychange', update); clearInterval(timer) }
  }, [user, verified, refresh])

  async function changeCheckin(id: string, done: boolean) {
    if (!user || !today || busyId) return
    setBusyId(id); setError('')
    const oldCheckins = checkins
    setCheckins(previous => done
      ? [...previous.filter(item => !(item.habit_id === id && item.day === today)), { habit_id: id, user_id: user.uid, day: today, completed_at: new Date().toISOString() }]
      : previous.filter(item => !(item.habit_id === id && item.day === today)))
    try { await setTodayCheckin(user.uid, id, done, today); await refresh() }
    catch (cause) { setCheckins(oldCheckins); setError(cause instanceof Error ? cause.message : 'Could not save completion') }
    finally { setBusyId(null) }
  }

  if (!firebaseReady) return <div className="launch-screen"><span className="wordmark">Journey</span><span>App setup is in progress.</span></div>
  if (!authReady) return <div className="launch-screen"><span className="wordmark">Journey</span><span>Loading your journey…</span></div>
  if (!user) return <AuthScreen />
  if (!verified) return <VerifyEmail user={user} onVerified={() => setVerified(true)} />
  if (loading || !profile || !today) return <div className="launch-screen"><span className="wordmark">Journey</span><span>{loading ? 'Getting your habits ready…' : 'Could not load your habits.'}</span>{error ? <p role="alert">{error}</p> : null}{!loading ? <button className="primary-button" onClick={() => { setError(''); setLoading(true); refresh().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load your account')).finally(() => setLoading(false)) }}>Retry</button> : null}</div>

  return <div className="app-shell">
    <div className="app-topbar"><span className="wordmark">Journey<span className="wordmark-swish" /></span></div>
    <main className="app-main">
      {error ? <div className="error-banner" role="alert"><span>{error}</span><button type="button" onClick={() => { setError(''); refresh().catch(() => setError('Could not sync your latest progress.')) }}>Retry</button></div> : null}
      {selectedDay ? <DayDetail day={selectedDay} today={today} habits={habits} checkins={checkins} onBack={() => setSelectedDay(null)} />
        : tab === 'today' ? <TodayView habits={habits} checkins={checkins} today={today} busyId={busyId} onAdd={() => { setTab('habits'); setFormRequest('add') }} onCheck={changeCheckin} />
        : tab === 'progress' ? <ProgressView habits={habits} checkins={checkins} today={today} onDay={setSelectedDay} />
        : tab === 'habits' ? <HabitsView uid={user.uid} habits={habits} today={today} onRefresh={refresh} formRequest={formRequest} onClearRequest={() => setFormRequest(null)} />
        : <AccountView user={user} profile={profile} recovery={false} onRefresh={refresh} />}
    </main>
    {!selectedDay ? <nav className="bottom-nav" aria-label="Main navigation">{tabs.map(({ id, title, Icon }) => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setFormRequest(null) }}><Icon size={22} strokeWidth={tab === id ? 2.5 : 2} aria-hidden="true" /><span>{title}</span></button>)}</nav> : null}
  </div>
}

function VerifyEmail({ user, onVerified }: { user: User; onVerified: () => void }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function check() {
    setBusy(true); setMessage('')
    try { await reload(user); if (user.emailVerified) { await getIdToken(user, true); onVerified() } else setMessage('Still waiting for verification. Check the link in your email.') }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not check verification') }
    finally { setBusy(false) }
  }
  async function resend() {
    setBusy(true); setMessage('')
    try { await sendEmailVerification(user); setMessage('A new verification email is on its way.') }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Could not resend email') }
    finally { setBusy(false) }
  }
  return <main className="auth-shell"><div className="auth-art"><img src="/journey-island.png" alt="" /></div><div className="auth-panel verify-panel"><span className="wordmark">Journey<span className="wordmark-swish" /></span><MailCheck size={42} color="#1236ea" /><h1>Check your email.</h1><p className="auth-intro">We sent a verification link to <strong>{user.email}</strong>. Open it, then come back here.</p><div className="form-stack"><button className="primary-button" onClick={check} disabled={busy}>I verified my email</button><button className="outline-button" onClick={resend} disabled={busy}>Resend email</button><button className="inline-link" onClick={() => signOut(auth)}>Use a different account</button>{message ? <p role="status" className="form-message">{message}</p> : null}</div></div></main>
}
