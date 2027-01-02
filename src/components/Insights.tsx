import { ChevronLeft } from 'lucide-react'
import { formatDate, type Habit, type Checkin } from '../lib/dates'
import { insights } from '../lib/insights'

type Props = { habits: Habit[]; checkins: Checkin[]; today: string; onBack: () => void }

export default function Insights({ habits, checkins, today, onBack }: Props) {
  const { start, end, rate, previous, rows, suggestion } = insights(habits, checkins, today)
  const delta = rate !== null && previous !== null ? rate - previous : null
  const date = (key: string) => formatDate(key, { month: 'short', day: 'numeric', year: key.slice(0,4) !== end.slice(0,4) || key === end ? 'numeric' : undefined })
  return <section className="screen insights">
    <button className="text-back" onClick={onBack}><ChevronLeft size={20}/>Progress</button>
    <h1>Insights</h1>
    <p>Last 4 weeks · {date(start)} – {date(end)}</p>
    {rate === null ? <p>No habits were planned in the last four weeks.</p> : <>
      <div className="insight-summary">
        <div><strong>{rate}%</strong> of planned habits completed</div>
        {delta !== null && <p>{delta === 0 ? 'Same as' : <><b>{delta > 0 ? '↑' : '↓'} {Math.abs(delta)} {Math.abs(delta) === 1 ? 'point' : 'points'}</b> from</>} {previous}% the previous 4 weeks</p>}
      </div>
      <h2>How each habit went</h2>
      {rows.map(({habit, done, total}) => <div key={habit.id} className="insight-habit">
        <div><strong>{habit.name}</strong><span>{done} of {total}</span></div>
        <div aria-hidden="true"><div style={{width: done / total * 100 + '%', background: done / total < .5 ? '#ed7927' : done === total ? '#327339' : '#83a262'}} /></div>
      </div>)}
      {suggestion && <aside><h3>Try this week</h3><strong>{suggestion.title}</strong><p>{suggestion.reason}</p></aside>}
    </>}
  </section>
}
