import { ArrowLeft } from 'lucide-react'
import type { Habit } from '../lib/dates'
import { cadenceTimeline, describeWeekdays, formatDate } from '../lib/dates'

type Props = { habit: Habit; today: string; onBack: () => void }

export default function ScheduleHistory({ habit, today, onBack }: Props) {
  const timeline = cadenceTimeline(habit)
  const currentIndex = timeline.reduce((last, revision, index) => revision.effective_from <= today ? index : last, -1)

  return <section className="screen schedule-history-screen" aria-label={`Schedule history for ${habit.name}`}>
    <button type="button" className="text-back" onClick={onBack}><ArrowLeft size={21} /> Back to edit habit</button>
    <p className="eyebrow">{habit.emoji || '✨'} {habit.name}</p>
    <h1>Schedule history</h1>
    <p className="schedule-history-intro">The days this habit was planned to count. Earlier dates keep the schedule that applied then.</p>
    <ol className="schedule-timeline">
      {timeline.map((revision, index) => ({ revision, index })).reverse().map(({ revision, index }) => {
        const status = revision.effective_from > today ? 'Upcoming' : index === currentIndex ? 'Current' : 'Earlier'
        return <li className="schedule-timeline__item" key={`${revision.effective_from}-${index}`}>
          <span className={`schedule-timeline__dot ${status === 'Current' ? 'schedule-timeline__dot--current' : ''}`} aria-hidden="true" />
          <div className="schedule-timeline__card">
            <div className="schedule-timeline__meta"><span>{index === 0 ? 'Started' : 'From'} {formatDate(revision.effective_from, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className={`schedule-timeline__status schedule-timeline__status--${status.toLowerCase()}`}>{status}</span></div>
            <strong>{describeWeekdays(revision.weekdays)}</strong>
            {index > 0 ? <small>Saved {formatDate(revision.changed_on, { month: 'short', day: 'numeric', year: 'numeric' })}</small> : null}
          </div>
        </li>
      })}
    </ol>
  </section>
}
