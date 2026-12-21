import { CalendarDays, House, Layers3, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { User } from 'firebase/auth'
import AccountView from './components/AccountView'
import DayDetail from './components/DayDetail'
import HabitsView from './components/HabitsView'
import ProgressView from './components/ProgressView'
import TodayView from './components/TodayView'
import Brand from './components/Brand'
import { addDays, dateKeyInZone, type Checkin, type Habit } from './lib/dates'
import type { Profile } from './lib/firebase'

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
const today = dateKeyInZone(new Date(), zone)
const yesterday = addDays(today, -1)
const start = addDays(today, -22)
const created = new Date().toISOString()
const sampleHabits: Habit[] = [
  { id: 'water', user_id: 'preview', name: 'Drink water', emoji: '💧', start_date: start, removed_on: null, created_at: created, updated_at: created },
  { id: 'read', user_id: 'preview', name: 'Read 20 minutes', emoji: '📖', start_date: start, removed_on: null, created_at: created, updated_at: created },
  { id: 'exercise', user_id: 'preview', name: 'Move your body', emoji: '🏃', start_date: start, removed_on: null, created_at: created, updated_at: created },
  { id: 'meditate', user_id: 'preview', name: 'Meditate', emoji: '🧘', start_date: start, removed_on: today, created_at: created, updated_at: created },
]
const sampleCheckins: Checkin[] = [
  { habit_id: 'water', user_id: 'preview', day: today, completed_at: created },
  { habit_id: 'read', user_id: 'preview', day: today, completed_at: created },
  ...Array.from({ length: 21 }, (_, index) => addDays(yesterday, -index)).flatMap((day, index) =>
    (index % 4 === 0 ? ['water', 'read', 'exercise', 'meditate'] : index % 3 === 0 ? ['water', 'read'] : ['water']).map(habit_id => ({ habit_id, user_id: 'preview', day, completed_at: created }))),
]
const profile: Profile = { id: 'preview', display_name: 'Alex', time_zone: zone, time_zone_mode: 'auto' }
const previewUser = { uid: 'preview', email: 'alex@example.com' } as User

export default function PreviewApp() {
  const [tab, setTab] = useState<'today' | 'progress' | 'habits' | 'account'>('today')
  const [day, setDay] = useState<string | null>(null)
  const [checkins, setCheckins] = useState(sampleCheckins)
  const [formRequest, setFormRequest] = useState<'add' | null>(null)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }) }, [tab, day])
  return <div className="app-shell">
    <div className="app-topbar"><Brand onHome={() => { setDay(null); setTab('today') }} /></div>
    <main className="app-main">
      {day ? <DayDetail day={day} today={today} habits={sampleHabits} checkins={checkins} busyId={null} onCheck={(id, done) => setCheckins(previous => done ? [...previous, { habit_id: id, user_id: 'preview', day: today, completed_at: created }] : previous.filter(checkin => !(checkin.habit_id === id && checkin.day === today)))} onBack={() => setDay(null)} />
        : tab === 'today' ? <TodayView displayName={profile.display_name} habits={sampleHabits} checkins={checkins} today={today} busyId={null} onAdd={() => { setTab('habits'); setFormRequest('add') }} onCheck={(id, done) => setCheckins(previous => done ? [...previous, { habit_id: id, user_id: 'preview', day: today, completed_at: created }] : previous.filter(checkin => !(checkin.habit_id === id && checkin.day === today)))} />
        : tab === 'progress' ? <ProgressView habits={sampleHabits} checkins={checkins} today={today} onDay={setDay} />
        : tab === 'habits' ? <HabitsView uid="preview" habits={sampleHabits} today={today} timeZone={zone} onRefresh={async () => {}} onRemoveOptimistic={() => () => {}} formRequest={formRequest} onClearRequest={() => setFormRequest(null)} />
        : <AccountView user={previewUser} profile={profile} onRefresh={async () => {}} />}
    </main>
    {!day ? <nav className="bottom-nav" aria-label="Main navigation">{([
      ['today', 'Today', House], ['progress', 'Progress', CalendarDays], ['habits', 'Habits', Layers3], ['account', 'Account', UserRound],
    ] as const).map(([id, title, Icon]) => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setFormRequest(null) }}><Icon size={22} aria-hidden="true" /><span>{title}</span></button>)}</nav> : null}
  </div>
}
