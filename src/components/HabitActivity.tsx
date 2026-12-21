import { ArrowLeft } from 'lucide-react'
import type { Checkin, Habit, HabitChange } from '../lib/dates'
import { formatDate, historicalChanges, plannedHabits } from '../lib/dates'

type Activity = HabitChange | { kind: 'checkin'; day: string; changed_at: string }
type Entry = { habit: Habit; change: Activity }

function entriesFor(habit: Habit): Entry[] {
  return historicalChanges(habit).map(change => ({ habit, change }))
}

function description(change: Activity): string {
  switch (change.kind) {
    case 'created': return `Created · ${change.to || 'every day'}`
    case 'name': return `Renamed from “${change.from}” to “${change.to}”`
    case 'emoji': return `Emoji changed from ${change.from} to ${change.to}`
    case 'schedule': return change.effective_from && change.effective_from !== change.day
      ? `Scheduled ${change.from} → ${change.to} from ${formatDate(change.effective_from, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : `Schedule changed from ${change.from} to ${change.to}`
    case 'removed': return 'Removed from tracking'
    case 'checkin': return 'Completion saved · this habit no longer counts toward this day’s plan'
  }
}

export default function HabitActivity({ habits, checkins, onBack }: { habits: Habit[]; checkins: Checkin[]; onBack: () => void }) {
  const habitById = new Map(habits.map(habit => [habit.id, habit]))
  const retainedCheckins: Entry[] = checkins.flatMap(checkin => {
    const habit = habitById.get(checkin.habit_id)
    const changedThatDay = habit?.change_log?.some(change => change.kind === 'schedule' && change.day === checkin.day)
      || habit?.cadence_history?.some(revision => revision.changed_on === checkin.day && revision.effective_from === checkin.day)
    return habit && changedThatDay && habit.start_date <= checkin.day && !plannedHabits([habit], checkin.day).length
      ? [{ habit, change: { kind: 'checkin', day: checkin.day, changed_at: checkin.completed_at } }]
      : []
  })
  const entries = [...habits.flatMap(entriesFor), ...retainedCheckins].sort((a, b) => b.change.day.localeCompare(a.change.day) || b.change.changed_at.localeCompare(a.change.changed_at))
  const days = [...new Set(entries.map(entry => entry.change.day))]

  return <section className="screen habit-activity-screen" aria-label="Habit activity log">
    <button type="button" className="text-back" onClick={onBack}><ArrowLeft size={21} /> Back to habits</button>
    <h1>Activity log</h1>
    <p className="schedule-history-intro">A simple record of what changed and when. Past plans and check-ins stay saved.</p>
    {days.length ? days.map(day => <section className="activity-day" key={day} aria-label={formatDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}>
      <h2>{formatDate(day, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</h2>
      <ol className="activity-list">{entries.filter(entry => entry.change.day === day).map(({ habit, change }, index) => <li className="activity-card" key={`${habit.id}-${change.changed_at}-${change.kind}-${index}`}>
        <span className="activity-emoji" aria-hidden="true">{habit.emoji || '✨'}</span>
        <div><strong>{habit.name}</strong><p>{description(change)}</p></div>
      </li>)}</ol>
    </section>) : <div className="empty-state"><h3>No changes yet</h3><p>Your habit updates will appear here.</p></div>}
  </section>
}
