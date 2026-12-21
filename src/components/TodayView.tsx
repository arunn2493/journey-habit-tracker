import { Plus } from 'lucide-react'
import type { Checkin, Habit } from '../lib/dates'
import { dayProgress, formatDate } from '../lib/dates'
import SwipeHabitRow from './SwipeHabitRow'

type Props = {
  displayName: string
  habits: Habit[]
  checkins: Checkin[]
  today: string
  busyId: string | null
  onAdd: () => void
  onCheck: (id: string, done: boolean) => void
}

export default function TodayView({ displayName, habits, checkins, today, busyId, onAdd, onCheck }: Props) {
  const { planned, completedIds, done, total } = dayProgress(habits, checkins, today, today)
  const percentage = total ? (done / total) * 100 : 0
  const name = displayName.trim()
  const encouragement = !total
    ? 'Your next step starts whenever you’re ready.'
    : done === total
      ? 'You showed up for every habit today. Take that in.'
      : done === 0
        ? 'Start with one small step. The rest can follow.'
        : 'You’re building momentum. Keep going at your pace.'
  return (
    <section className="screen today-screen">
      <header className="today-hero">
        <p className="eyebrow">{formatDate(today, { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}</p>
        <h1>{name ? `Hello, ${name}.` : 'Hello there.'}</h1>
        <p className="today-encouragement">{encouragement}</p>
        <p className="today-progress-copy">{total ? `${done} of ${total} complete` : 'Your journey starts here'}</p>
        <div className="progress-track" role="progressbar" aria-label="Today’s habits completed" aria-valuenow={done} aria-valuemax={total} aria-valuemin={0}>
          <div className="progress-fill" style={{ width: `${percentage}%` }} />
        </div>
      </header>
      {planned.length ? <div className="section-title-row"><h2>Habits</h2><button type="button" className="small-primary-button" onClick={onAdd}><Plus size={20} strokeWidth={2.8} /> Add habit</button></div> : null}
      {planned.length ? (
        <div className="today-list">
          {planned.map(habit => {
            const isDone = completedIds.has(habit.id)
            return <SwipeHabitRow key={habit.id} habit={habit} done={isDone} busy={busyId === habit.id} onChange={doneState => onCheck(habit.id, doneState)} />
          })}
        </div>
      ) : (
        <div className="empty-state"><span className="empty-state__mark">✳</span><h3>{habits.some(habit => !habit.removed_on) ? 'Nothing planned today' : 'Your journey starts here'}</h3><p>{habits.some(habit => !habit.removed_on) ? 'Your habits are scheduled for other days.' : 'Choose a habit to begin making progress.'}</p><button type="button" className="outline-button" onClick={onAdd}>{habits.some(habit => !habit.removed_on) ? 'View habits' : 'Create your first habit'}</button></div>
      )}
    </section>
  )
}
