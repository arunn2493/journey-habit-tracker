import { CalendarDays, Layers3, UserRound, House, MailCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getIdToken, onAuthStateChanged, reload, sendEmailVerification, signOut, type User } from 'firebase/auth'
import AccountView from './components/AccountView'
import AuthScreen from './components/AuthScreen'
import DayDetail from './components/DayDetail'
import HabitsView from './components/HabitsView'
import ProgressView from './components/ProgressView'
import TodayView from './components/TodayView'
import Brand from './components/Brand'
import CompletionCelebration from './components/CompletionCelebration'
import { canEditDay, completesToday, dateKeyInZone, plannedHabits, reorderTodayHabits, sortHabitsByOrder, type Checkin, type Habit } from './lib/dates'
import { auth, firebaseReady, loadProfile, loadRecords, saveSymbol, saveHabitOrder, saveProfile, setRecentCheckin, type Profile } from './lib/firebase'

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
  const [orderBusy, setOrderBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [celebration, setCelebration] = useState<number | null>(null)
  const celebrationSequence = useRef(0)
  const habitRevision = useRef(0)
  const symbolRevision = useRef(0)
  const authEpoch = useRef(0)
  const checkinRevision = useRef(0)
  const checkinPending = useRef(false)
  const orderPending = useRef(false)
  const history = useRef<Tab[]>([])
  const edgeStart = useRef<{ x: number; y: number } | null>(null)
  const dismissCelebration = useCallback(() => setCelebration(null), [])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }) }, [tab, selectedDay])

  useEffect(() => onAuthStateChanged(auth, nextUser => {
    const epoch = ++authEpoch.current
    setUser(null)
    setProfile(null)
    setHabits([])
    setCheckins([])
    setToday('')
    setBusyId(null)
    setOrderBusy(false)
    checkinPending.current = false
    orderPending.current = false
    checkinRevision.current += 1
    setLoading(false)
    setError('')
    setCelebration(null)
    if (nextUser && !nextUser.providerData.some(provider => provider.providerId === 'google.com')) {
      signOut(auth).catch(() => setError('Please sign in with Google.'))
      setAuthReady(true)
      return
    }
    if (!nextUser) { setVerified(false); setTab('today'); setAuthReady(true); return }
    setAuthReady(false)
    getIdToken(nextUser, true).then(() => {
      if (epoch !== authEpoch.current || auth.currentUser?.uid !== nextUser.uid) return
      setUser(nextUser)
      setVerified(Boolean(nextUser.emailVerified))
      setAuthReady(true)
    }).catch(cause => {
      if (epoch !== authEpoch.current) return
      setUser(nextUser)
      setVerified(Boolean(nextUser.emailVerified))
      setError(cause instanceof Error ? cause.message : 'Could not refresh sign-in')
      setAuthReady(true)
    })
  }), [])

  const refresh = useCallback(async () => {
    if (!user || !verified) return
    const epoch = authEpoch.current
    const revision = checkinRevision.current
    const pending = checkinPending.current
    try {
      const revisionAtLoad = habitRevision.current
      const symbolAtLoad = symbolRevision.current
      const nextProfile = await loadProfile(user.uid)
      if (epoch !== authEpoch.current) return
      const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      if (nextProfile.time_zone_mode === 'auto' && nextProfile.time_zone !== deviceZone) {
        await saveProfile(user.uid, nextProfile.display_name, deviceZone, 'auto')
        nextProfile.time_zone = deviceZone
      }
      const records = await loadRecords(user.uid, nextProfile.time_zone)
      if (epoch !== authEpoch.current) return
      setProfile(current => current && symbolAtLoad !== symbolRevision.current ? { ...nextProfile, completion_symbol: current.completion_symbol } : nextProfile)
      if (revisionAtLoad === habitRevision.current && !orderPending.current) setHabits(sortHabitsByOrder(records.habits, nextProfile.habit_order))
      if (!pending && !checkinPending.current && revision === checkinRevision.current) setCheckins(records.checkins)
      setToday(records.today)
    } catch (cause) {
      if (epoch === authEpoch.current) throw cause
    }
  }, [user, verified])

  useEffect(() => {
    if (!user || !verified) return
    const epoch = authEpoch.current
    setLoading(true)
    refresh().catch(cause => { if (epoch === authEpoch.current) setError(cause instanceof Error ? cause.message : 'Could not load your account') }).finally(() => { if (epoch === authEpoch.current) setLoading(false) })
  }, [user, verified, refresh])

  useEffect(() => {
    if (!user || !verified) return
    const update = () => { if (document.visibilityState === 'visible') refresh().catch(() => setError('Could not sync your latest progress.')) }
    document.addEventListener('visibilitychange', update)
    const timer = window.setInterval(update, 60_000)
    return () => { document.removeEventListener('visibilitychange', update); clearInterval(timer) }
  }, [user, verified, refresh])

  async function changeCheckin(id: string, done: boolean, day = today) {
    if (!user || !profile || !today || !canEditDay(day, today) || !plannedHabits(habits, day).some(habit => habit.id === id) || checkinPending.current) return
    const epoch = authEpoch.current
    checkinPending.current = true
    checkinRevision.current += 1
    const shouldCelebrate = day === today && done && completesToday(habits, checkins, today, id)
    if (!done && day === today) setCelebration(null)
    setBusyId(id); setError('')
    const oldCheckins = checkins
    setCheckins(previous => done
      ? [...previous.filter(item => !(item.habit_id === id && item.day === day)), { habit_id: id, user_id: user.uid, day, completed_at: new Date().toISOString() }]
      : previous.filter(item => !(item.habit_id === id && item.day === day)))
    try {
      await setRecentCheckin(user.uid, id, done, day, today, profile.time_zone)
      if (epoch !== authEpoch.current) return
      if (shouldCelebrate && profile && today === dateKeyInZone(new Date(), profile.time_zone)) {
        celebrationSequence.current += 1
        setCelebration(celebrationSequence.current)
      }
    }
    catch (cause) { if (epoch === authEpoch.current) { checkinRevision.current += 1; setCheckins(oldCheckins); setError(cause instanceof Error ? cause.message : 'Could not save completion') } }
    finally { if (epoch === authEpoch.current) { checkinPending.current = false; setBusyId(null) } }
  }

  async function changeOrder(id: string, targetIndex: number) {
    if (!user || !profile || !today || orderPending.current) return
    const next = reorderTodayHabits(habits, today, id, targetIndex)
    if (next === habits) return
    const epoch = authEpoch.current
    const previous = habits
    orderPending.current = true
    setOrderBusy(true)
    setError('')
    setHabits(next)
    try {
      const order = next.map(habit => habit.id)
      await saveHabitOrder(user.uid, order)
      if (epoch !== authEpoch.current) return
      setProfile(current => current ? { ...current, habit_order: order } : current)
    } catch (cause) {
      if (epoch === authEpoch.current) {
        setHabits(previous)
        setError(cause instanceof Error ? cause.message : 'Could not save habit order')
      }
    } finally {
      if (epoch === authEpoch.current) { orderPending.current = false; setOrderBusy(false) }
    }
  }

  async function chooseSymbol(symbol: 'star' | 'chain') {
    if (!user || !profile) return
    const epoch = authEpoch.current
    const revision = ++symbolRevision.current
    setProfile({ ...profile, completion_symbol: symbol })
    try {
      await saveSymbol(user.uid, symbol)
    } catch {
      if (epoch !== authEpoch.current || revision !== symbolRevision.current) return
      setError('Could not save your calendar choice. Please try again.')
      await refresh().catch(() => setProfile(current => current && ({ ...current, completion_symbol: profile.completion_symbol })))
    } finally {
      symbolRevision.current += 1
    }
  }

  function navigate(next: Tab) {
    if (selectedDay) setSelectedDay(null)
    if (next !== tab) history.current.push(tab)
    setTab(next)
    setFormRequest(null)
  }

  function goBack() {
    if (selectedDay) { setSelectedDay(null); return }
    if (document.querySelector('.habit-form-screen, .habit-activity-screen')) { window.dispatchEvent(new Event('journey:back')); return }
    setTab(history.current.pop() || 'today')
  }

  function removeOptimistically(id: string): () => void {
    const oldHabits = habits
    const oldCheckins = checkins
    setHabits(previous => previous.map(habit => habit.id === id ? { ...habit, removed_on: today } : habit))
    setCheckins(previous => previous.filter(item => !(item.habit_id === id && item.day === today)))
    return () => { setHabits(oldHabits); setCheckins(oldCheckins) }
  }

  if (!firebaseReady) return <div className="launch-screen"><Brand /><span>App setup is in progress.</span></div>
  if (!authReady) return <div className="launch-screen"><Brand /><span>Loading your journey…</span></div>
  if (!user) return <AuthScreen />
  if (!verified) return <VerifyEmail user={user} onVerified={() => setVerified(true)} />
  if (loading || !profile || !today) return <div className="launch-screen"><Brand /><span>{loading ? 'Getting your habits ready…' : 'Could not load your habits.'}</span>{error ? <p role="alert">{error}</p> : null}{!loading ? <button className="primary-button" onClick={() => { setError(''); setLoading(true); refresh().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load your account')).finally(() => setLoading(false)) }}>Retry</button> : null}</div>

  return <div className="app-shell" onPointerDownCapture={event => {
    if (event.clientX <= 28 && !(event.target as Element).closest('.swipe-habit, input, select, textarea, .modal-backdrop')) edgeStart.current = { x: event.clientX, y: event.clientY }
    else edgeStart.current = null
  }} onPointerUpCapture={event => {
    const start = edgeStart.current
    edgeStart.current = null
    if (start && event.clientX - start.x > 75 && Math.abs(event.clientY - start.y) < 60) goBack()
  }} onPointerCancelCapture={() => { edgeStart.current = null }}>
    <div className="app-topbar"><Brand onHome={() => navigate('today')} /></div>
    <main className="app-main">
      {error ? <div className="error-banner" role="alert"><span>{error}</span><button type="button" onClick={() => { setError(''); refresh().catch(() => setError('Could not sync your latest progress.')) }}>Retry</button></div> : null}
      {selectedDay ? <DayDetail day={selectedDay} today={today} habits={habits} checkins={checkins} busyId={busyId} onCheck={changeCheckin} onBack={() => setSelectedDay(null)} />
        : tab === 'today' ? <TodayView displayName={profile.display_name} habits={habits} checkins={checkins} today={today} busyId={busyId} onAdd={() => { navigate('habits'); setFormRequest('add') }} onCheck={changeCheckin} onReorder={changeOrder} orderBusy={orderBusy} />
        : tab === 'progress' ? <ProgressView symbol={profile.completion_symbol} onSymbol={chooseSymbol} habits={habits} checkins={checkins} today={today} onDay={setSelectedDay} />
        : tab === 'habits' ? <HabitsView uid={user.uid} habits={habits} checkins={checkins} today={today} timeZone={profile.time_zone} onAdded={habit => {
          if (auth.currentUser?.uid !== habit.user_id) return
          habitRevision.current += 1
          setHabits(items => items.some(item => item.id === habit.id) ? items : [...items, habit])
        }} onRefresh={refresh} onRemoveOptimistic={removeOptimistically} formRequest={formRequest} onClearRequest={() => setFormRequest(null)} />
        : <AccountView user={user} profile={profile} onRefresh={refresh} />}
    </main>
    {celebration !== null && profile ? <CompletionCelebration key={celebration} name={profile.display_name} aboveNav={!selectedDay} onClose={dismissCelebration} /> : null}
    {!selectedDay ? <nav className="bottom-nav" aria-label="Main navigation">{tabs.map(({ id, title, Icon }) => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={22} strokeWidth={tab === id ? 2.5 : 2} aria-hidden="true" /><span>{title}</span></button>)}</nav> : null}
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
  return <main className="auth-shell"><div className="auth-panel verify-panel"><Brand /><MailCheck size={42} color="#315D38" /><h1>Check your email.</h1><p className="auth-intro">We sent a verification link to <strong>{user.email}</strong>. Open it, then come back here.</p><div className="form-stack"><button className="primary-button" onClick={check} disabled={busy}>I verified my email</button><button className="outline-button" onClick={resend} disabled={busy}>Resend email</button><button className="inline-link" onClick={() => signOut(auth)}>Use a different account</button>{message ? <p role="status" className="form-message">{message}</p> : null}</div></div></main>
}
