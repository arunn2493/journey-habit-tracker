import { ArrowLeft, Check } from 'lucide-react'
import type { Checkin, Habit } from '../lib/dates'
import { cadenceChanges, canEditDay, dayProgress, describeWeekdays, formatDate, formatDayHeading } from '../lib/dates'

type Props = { day: string; today: string; habits: Habit[]; checkins: Checkin[]; busyId: string | null; onCheck: (id: string, done: boolean, day: string) => void; onBack: () => void }

export default function DayDetail({ day, today, habits, checkins, busyId, onCheck, onBack }: Props) {
  const { planned, completedIds, done, total, status } = dayProgress(habits, checkins, day, today)
  const completed = planned.filter(habit => completedIds.has(habit.id))
  const remaining = planned.filter(habit => !completedIds.has(habit.id))
  const future = day > today
  const editable = canEditDay(day, today)
  const removed = planned.filter(habit => habit.removed_on)
  const cadenceNotes = habits.flatMap(habit => cadenceChanges(habit).filter(change => change.effective_from === day).map(change => ({ habit, change })))
  return (
    <section className="screen day-detail-screen">
      <button type="button" className="text-back" onClick={onBack}><ArrowLeft size={21} /> Back to progress</button>
      <p className="eyebrow">{formatDayHeading(day)}</p>
      <h1>{future ? 'Coming up' : status === 'complete' ? 'A day to remember.' : 'Day detail'}</h1>
      <p className="detail-subtitle">{total ? `${done} of ${total} complete` : 'No habits planned'}</p>
      {total === 0 ? <div className="empty-state"><span className="empty-state__mark">✳</span><h3>No habits planned</h3><p>This date does not count toward a complete day.</p></div> : null}
      {completed.length ? <div className="detail-group"><h2>Completed ({completed.length})</h2>{completed.map(habit => <HabitDetailRow key={habit.id} habit={habit} day={day} done busy={busyId !== null} onToggle={editable ? () => onCheck(habit.id, false, day) : undefined} />)}</div> : null}
      {remaining.length ? <div className="detail-group"><h2>{future ? 'Planned' : 'Missed'} ({remaining.length})</h2>{remaining.map(habit => <HabitDetailRow key={habit.id} habit={habit} day={day} done={false} busy={busyId !== null} onToggle={editable ? () => onCheck(habit.id, true, day) : undefined} />)}</div> : null}
      {removed.length ? <div className="removed-notes">{removed.map(habit => <p key={habit.id}>* {habit.name} removed on {formatDate(habit.removed_on!, { month: 'short', day: 'numeric', year: 'numeric' })}.</p>)}</div> : null}
      {cadenceNotes.length ? <div className="removed-notes">{cadenceNotes.map(({ habit, change }) => <p key={`${habit.id}-${change.effective_from}`}>* {habit.emoji || '✨'} {habit.name}: schedule changed on {formatDate(change.changed_on, { month: 'short', day: 'numeric', year: 'numeric' })} to {describeWeekdays(change.weekdays)} (from {formatDate(change.effective_from, { month: 'short', day: 'numeric', year: 'numeric' })}).</p>)}</div> : null}
      {!future && !editable ? <p className="history-note">Dates older than two days are view only.</p> : null}
    </section>
  )
}

function HabitDetailRow({ habit, day, done, busy = false, onToggle }: { habit: Habit; day: string; done: boolean; busy?: boolean; onToggle?: () => void }) {
  const markClass = `detail-mark ${done ? 'detail-mark--done' : ''}`
  return <div className="detail-row"><span className="detail-emoji" aria-hidden="true">{habit.emoji || '✨'}</span><strong>{habit.name}{habit.removed_on ? <sup>*</sup> : null}</strong>{onToggle ? <button type="button" className={`${markClass} detail-toggle`} aria-label={`${done ? 'Undo' : 'Complete'} ${habit.name} for ${formatDate(day, { month: 'long', day: 'numeric', year: 'numeric' })}`} aria-pressed={done} disabled={busy} onClick={onToggle}>{done ? <Check size={22} strokeWidth={3.2} /> : null}</button> : <span className={markClass} aria-hidden="true">{done ? <Check size={22} strokeWidth={3.2} /> : null}</span>}</div>
}
