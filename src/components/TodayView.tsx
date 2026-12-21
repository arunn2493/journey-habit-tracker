import { Plus } from 'lucide-react'
import type { Checkin, Habit } from '../lib/dates'
import { dayProgress, formatDate } from '../lib/dates'
import HoldButton from './HoldButton'

type Props = {
  habits: Habit[]
  checkins: Checkin[]
  today: string
  busyId: string | null
  onAdd: () => void
  onCheck: (id: string, done: boolean) => void
}

export default function TodayView({ habits, checkins, today, busyId, onAdd, onCheck }: Props) {
  const { planned, completedIds, done, total } = dayProgress(habits, checkins, today, today)
  const percentage = total ? (done / total) * 100 : 0
  return (
    <section className="screen today-screen">
      <header className="today-hero">
        <img className="today-illustration" src="/journey-island.png" alt="" />
        <p className="eyebrow">{formatDate(today, { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase()}</p>
        <h1>Today</h1>
        <p className="today-progress-copy">{total ? `${done} of ${total} complete` : 'Your journey starts here'}</p>
        <div className="progress-track" role="progressbar" aria-label="Today’s habits completed" aria-valuenow={done} aria-valuemax={total} aria-valuemin={0}>
          <div className="progress-fill" style={{ width: `${percentage}%` }} />
        </div>
      </header>
      <div className="section-title-row">
        <h2>Habits</h2>
        <button type="button" className="small-primary-button" onClick={onAdd}><Plus size={20} strokeWidth={2.8} /> Add habit</button>
      </div>
      {planned.length ? (
        <div className="today-list">
          {planned.map((habit, index) => {
            const isDone = completedIds.has(habit.id)
            return (
              <div className={`today-habit ${isDone ? 'today-habit--done' : ''}`} key={habit.id}>
                <div className={`habit-monogram monogram-${index % 4}`} aria-hidden="true">{habit.name.trim().charAt(0).toUpperCase()}</div>
                <div className="today-habit__body"><strong>{habit.name}</strong><span>{isDone ? 'Completed today' : 'Ready when you are'}</span></div>
                <HoldButton name={habit.name} done={isDone} busy={busyId === habit.id} onChange={doneState => onCheck(habit.id, doneState)} />
              </div>
            )
          })}
        </div>
      ) : (
        <div className="empty-state"><span className="empty-state__mark">✳</span><h3>No habits for today</h3><p>Add a daily habit to start making progress.</p><button type="button" className="outline-button" onClick={onAdd}>Create your first habit</button></div>
      )}
    </section>
  )
}
