import Insights from './Insights'
import { ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Checkin, Habit } from '../lib/dates'
import { streaks, addDays, dateFromKey, datesInMonth, dayProgress, formatDate, monthKey, shiftMonth, startOfWeek } from '../lib/dates'

type Grain = 'week' | 'month' | 'year'
type Props = { habits: Habit[]; checkins: Checkin[]; today: string; onDay: (day: string) => void }
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function CompleteStar({ compact = false }: { compact?: boolean }) {
  return <svg width={compact ? 16 : 25} height={compact ? 16 : 25} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1.4 6 2.5 7.1 10.5 10.5-8 3.4-9.1 4.5-10.5 10.5C10.1 16.5 9 15.4 1.5 12 9 8.6 10.1 7.5 12 1.5Z" /></svg>
}

function DayTile({ day, habits, checkins, today, onDay, compact = false }: Props & { day: string; compact?: boolean }) {
  const { status } = dayProgress(habits, checkins, day, today)
  return (
    <button
      type="button"
      className={`day-tile day-tile--${status} ${day === today ? 'day-tile--today' : ''} ${compact ? 'day-tile--compact' : ''}`}
      onClick={() => onDay(day)}
      aria-label={`${formatDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}: ${status === 'complete' ? 'all habits complete' : status === 'partial' ? 'some habits complete' : status === 'missed' ? 'no habits complete' : status === 'empty' ? 'no habits planned' : 'upcoming'}`}
    >
      <span className="day-tile__number">{Number(day.slice(-2))}</span>
      <span className="day-tile__symbol" aria-hidden="true">{status === 'complete' ? <CompleteStar compact={compact} /> : status === 'partial' ? <span className="partial-mark" /> : status === 'empty' ? <span className="empty-mark" /> : status === 'missed' ? <span className="missed-mark" /> : null}</span>
    </button>
  )
}

function MonthGrid({ month, habits, checkins, today, onDay, compact = false }: Props & { month: string; compact?: boolean }) {
  const dates = datesInMonth(month)
  const firstDay = dateFromKey(dates[0]).getUTCDay()
  const pad = firstDay
  return (
    <div className={`month-grid ${compact ? 'month-grid--compact' : ''}`}>
      {weekdays.map(day => <span className="weekday" key={day}>{compact ? day.charAt(0) : day}</span>)}
      {Array.from({ length: pad }, (_, index) => <span key={`pad-${index}`} />)}
      {dates.map(day => <DayTile key={day} day={day} habits={habits} checkins={checkins} today={today} onDay={onDay} compact={compact} />)}
    </div>
  )
}

function StreakRow({ habits, checkins, today }: Pick<Props, 'habits' | 'checkins' | 'today'>) {
  const { current, best } = useMemo(() => streaks(habits, checkins, today), [habits, checkins, today])
  const duration = (count: number) => count === 1 ? '1 day' : count + ' days'
  return (
    <div className="streak-row">
      <span><Flame aria-hidden="true" fill="currentColor" />Current streak <strong>{duration(current)}</strong></span>
      <span><Trophy aria-hidden="true" />All-time best <strong>{duration(best)}</strong></span>
    </div>
  )
}

export default function ProgressView({ habits, checkins, today, onDay }: Props) {
  const [showInsights, setShowInsights] = useState(false)
  const [grain, setGrain] = useState<Grain>('month')
  const [cursor, setCursor] = useState(today)
  const currentMonth = monthKey(cursor)
  const currentYear = Number(cursor.slice(0, 4))

  function move(direction: number) {
    if (grain === 'week') setCursor(addDays(cursor, direction * 7))
    else if (grain === 'month') setCursor(`${shiftMonth(currentMonth, direction)}-01`)
    else setCursor(`${currentYear + direction}-01-01`)
  }

  const weekStart = startOfWeek(cursor)
  const weekDates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  const rangeText = grain === 'week'
    ? `${formatDate(weekDates[0], { month: 'short', day: 'numeric' })} – ${formatDate(weekDates[6], { month: 'short', day: 'numeric', year: 'numeric' })}`
    : grain === 'month' ? formatDate(`${currentMonth}-01`, { month: 'long', year: 'numeric' }) : String(currentYear)

  useEffect(() => {
    if (!showInsights) return
    const back = () => setShowInsights(false)
    window.addEventListener('journey:back', back)
    return () => window.removeEventListener('journey:back', back)
  }, [showInsights])

  if (showInsights) return <Insights habits={habits} checkins={checkins} today={today} onBack={() => setShowInsights(false)} />

  return (
    <section className="screen progress-screen">
      <div className="progress-head"><div className="progress-title"><h1>Progress</h1>
        <button onClick={() => setShowInsights(true)}><ChartNoAxesColumnIncreasing size={17} aria-hidden="true"/>Insights</button>
      </div><p>Every day you show up counts.</p></div>
      <div className="grain-tabs" role="tablist" aria-label="Calendar view">
        {(['week', 'month', 'year'] as Grain[]).map(option => <button key={option} type="button" role="tab" aria-selected={grain === option} className={grain === option ? 'active' : ''} onClick={() => { setGrain(option); setCursor(today) }}>{option[0].toUpperCase() + option.slice(1)}</button>)}
      </div>
      {grain !== 'week' && <StreakRow habits={habits} checkins={checkins} today={today} />}
      <div className="calendar-heading"><button type="button" aria-label={`Previous ${grain}`} onClick={() => move(-1)}><ChevronLeft size={23} /></button><h2>{rangeText}</h2><button type="button" aria-label={`Next ${grain}`} onClick={() => move(1)}><ChevronRight size={23} /></button></div>
      {grain === 'week' ? (
        <div className="week-view">{weekDates.map((day, index) => <div className="week-day" key={day}><span>{weekdays[index]}</span><DayTile day={day} habits={habits} checkins={checkins} today={today} onDay={onDay} /></div>)}</div>
      ) : grain === 'month' ? (
        <MonthGrid month={currentMonth} habits={habits} checkins={checkins} today={today} onDay={onDay} />
      ) : (
        <div className="year-grid">{Array.from({ length: 12 }, (_, index) => {
          const month = `${currentYear}-${String(index + 1).padStart(2, '0')}`
          return <div className="year-month" key={month}><h3>{formatDate(`${month}-01`, { month: 'long' })}</h3><MonthGrid month={month} habits={habits} checkins={checkins} today={today} onDay={onDay} compact /></div>
        })}</div>
      )}
      <div className="calendar-legend"><span><b className="legend-star"><CompleteStar compact /></b> All complete</span><span><b className="legend-partial" /> Some complete</span><span><b className="legend-empty" /> No habits</span></div>
      <p className="calendar-help">Tap a date to see the habits planned for that day.</p>
    </section>
  )
}
