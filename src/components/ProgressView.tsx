import { ChevronLeft, ChevronRight } from 'lucide-react'
import { createContext, useContext, useState, useId } from 'react'
import type { Checkin, Habit } from '../lib/dates'
import { addDays, dateFromKey, datesInMonth, dayProgress, formatDate, monthKey, shiftMonth, startOfWeek } from '../lib/dates'

type Grain = 'week' | 'month' | 'year'
type Props = { habits: Habit[]; checkins: Checkin[]; today: string; onDay: (day: string) => void }
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function CompleteStar({ compact = false }: { compact?: boolean }) {
  return <svg width={compact ? 16 : 25} height={compact ? 16 : 25} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c1.4 6 2.5 7.1 10.5 10.5-8 3.4-9.1 4.5-10.5 10.5C10.1 16.5 9 15.4 1.5 12 9 8.6 10.1 7.5 12 1.5Z" /></svg>
}

type SymbolChoice = 'star' | 'chain'
const ChainContext = createContext<Map<string, string> | null>(null)

function ChainIcon({ compact = false }) {
  const id = useId()
  const size = compact ? 17 : 30
  return <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#79b779"/><stop offset=".5" stopColor="#367b43"/><stop offset="1" stopColor="#18552e"/></linearGradient></defs>
    <g transform="rotate(-40 18 18)" fill="none" strokeWidth="4" strokeLinecap="round">
      <rect x="1" y="12" width="19" height="12" rx="6" stroke="#205c32"/>
      <rect x="16" y="12" width="19" height="12" rx="6" stroke={`url(#${id})`}/>
      <path d="M11 12h3a6 6 0 0 1 6 6" stroke={`url(#${id})`}/>
      <path d="M11 24h3a6 6 0 0 0 6-6" stroke="#205c32"/>
    </g>
  </svg>
}

function CalendarLink({ day, classes }: { day: string; classes: string }) {
  const id = useId()
  const left = classes.includes('left-solid') && !classes.includes('enter-link')
  const right = classes.includes('right-solid') && !classes.includes('exit-link')
  // Alternate the apparent tilt of successive links, including across month boundaries.
  const height = (dateFromKey(day).getTime() / 86400000 | 0) % 2 === 0 ? 6 : 3.6
  const previousHeight = height === 6 ? 3.6 : 6
  const start = left ? -6 : 4
  const end = right ? 60 : 50
  const path = `M${start + height} 12 H${end - height} a${height} ${height} 0 0 0 0 ${-2*height} H${start + height} a${height} ${height} 0 0 0 0 ${2*height}`
  const ring = (shape: string) => <g fill="none">
    <path d={shape} stroke="#174c2b" strokeWidth="5"/>
    <path d={shape} stroke={`url(#${id})`} strokeWidth="3.4"/>
  </g>
  return <svg className="calendar-link" viewBox="0 -6 54 30" aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor="#aedc97"/><stop offset=".45" stopColor="#509753"/><stop offset="1" stopColor="#30733c"/>
    </linearGradient></defs>
    {ring(path)}
    {left && ring(`M-6 ${6+previousHeight} H${6-previousHeight} a${previousHeight} ${previousHeight} 0 0 0 ${previousHeight} ${-previousHeight}`)}
  </svg>
}

function DayTile({ day, habits, checkins, today, onDay, compact = false }: Props & { day: string; compact?: boolean }) {
  const chain = useContext(ChainContext)
  const { status } = dayProgress(habits, checkins, day, today)
  return (
    <button
      type="button"
      className={`day-tile ${chain?.get(day) || ""} day-tile--${status} ${day === today ? 'day-tile--today' : ''} ${compact ? 'day-tile--compact' : ''}`}
      onClick={() => onDay(day)}
      aria-label={`${formatDate(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}: ${status === 'complete' ? 'all habits complete' : status === 'partial' ? 'some habits complete' : status === 'missed' ? 'no habits complete' : status === 'empty' ? 'no habits planned' : 'upcoming'}`}
    >
      <span className="day-tile__number">{Number(day.slice(-2))}</span>
      <span className="day-tile__symbol" aria-hidden="true">{status === 'complete' ? chain ? <CalendarLink day={day} classes={chain.get(day) || ""} /> : <CompleteStar compact={compact} /> : status === 'partial' ? <span className="partial-mark" /> : status === 'empty' ? chain?.has(day) ? null : <span className="empty-mark" /> : status === 'missed' ? <span className="missed-mark" /> : null}</span>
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

export default function ProgressView({ habits, checkins, today, onDay, symbol = 'star', onSymbol }: Props & {
  symbol?: SymbolChoice
  onSymbol: (choice: SymbolChoice) => void
}) {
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
  const connections = symbol === 'chain' ? new Map<string, string>() : null
  if (connections) {
    const start = grain === 'week' ? weekStart : grain === 'month' ? currentMonth + '-01' : currentYear + '-01-01'
    const end = grain === 'week' ? weekDates[6] : grain === 'month' ? datesInMonth(currentMonth).at(-1)! : currentYear + '-12-31'
    // Include the nearest completed days outside the view for bridges across pages.
    let from = start
    let through = end
    for (const item of checkins) {
      if (item.day < start && (from === start || item.day > from)) from = item.day
      if (item.day > end && (through === end || item.day < through)) through = item.day
    }
    const mark = (key: string, style: string) => connections.set(key, (connections.get(key) || '') + ' ' + style)
    let last = ''
    const skipped: string[] = []
    for (let day = from; day <= through && day <= today; day = addDays(day, 1)) {
      const { status } = dayProgress(habits, checkins, day, today)
      if (status === 'empty' && last) {
        skipped.push(day)
        continue
      }
      if (status === 'complete' && last) {
        const path = [last, ...skipped, day]
        for (let i = 1; i < path.length; i++) {
          const wrap = path[i].endsWith('-01') || dateFromKey(path[i]).getUTCDay() === 0
          const line = skipped.length ? 'dots' : 'solid'
          mark(path[i-1], 'right-' + line + (wrap ? ' exit-link' : ''))
          mark(path[i], 'left-' + line + (wrap ? ' enter-link' : ''))
        }
      }
      last = status === 'complete' ? day : ''
      skipped.length = 0
    }
  }
  const rangeText = grain === 'week'
    ? `${formatDate(weekDates[0], { month: 'short', day: 'numeric' })} – ${formatDate(weekDates[6], { month: 'short', day: 'numeric', year: 'numeric' })}`
    : grain === 'month' ? formatDate(`${currentMonth}-01`, { month: 'long', year: 'numeric' }) : String(currentYear)

  return (
    <ChainContext.Provider value={connections}><section className="screen progress-screen">
      <div className="progress-head"><h1>Progress</h1><p>Every day you show up counts.</p></div>
      <div className="grain-tabs" role="tablist" aria-label="Calendar view">
        {(['week', 'month', 'year'] as Grain[]).map(option => <button key={option} type="button" role="tab" aria-selected={grain === option} className={grain === option ? 'active' : ''} onClick={() => { setGrain(option); setCursor(today) }}>{option[0].toUpperCase() + option.slice(1)}</button>)}
      </div>
      <div className="symbol-choice">
        <strong>Completion symbol</strong>
        <div role="group" aria-label="Completion symbol">
          <button aria-pressed={symbol === 'star'} onClick={() => onSymbol('star')}><CompleteStar compact /> Star</button>
          <button aria-pressed={symbol === 'chain'} onClick={() => onSymbol('chain')}><ChainIcon compact /> Chain</button>
        </div>
      </div>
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
      <div className="calendar-legend"><span><b className="legend-star">{connections ? <ChainIcon compact /> : <CompleteStar compact />}</b> All complete</span><span><b className="legend-partial" /> Some complete</span><span><b className={connections ? "dots-key" : "legend-empty"} /> No habits</span></div>
      <p className="calendar-help">Tap a date to see the habits planned for that day.</p>
    </section></ChainContext.Provider>
  )
}
