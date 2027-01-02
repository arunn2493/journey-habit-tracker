import { addDays, cadenceOn, dateFromKey, dayProgress, type Habit, type Checkin } from './dates'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function period(habits: Habit[], checkins: Checkin[], start: string, today: string) {
  const rows = habits.map(habit => ({ habit, done: 0, total: 0, misses: Array<number>(7).fill(0) }))
  const byId = new Map(rows.map(row => [row.habit.id, row]))
  const completeDays = Array<number>(7).fill(0)
  let done = 0
  let total = 0
  for (let i = 0; i < 28; i++) {
    const day = addDays(start, i)
    const weekday = dateFromKey(day).getUTCDay()
    const progress = dayProgress(habits, checkins, day, today)
    done += progress.done
    total += progress.total
    if (progress.status === 'complete') completeDays[weekday]++
    for (const habit of progress.planned) {
      const row = byId.get(habit.id)!
      row.total++
      if (progress.completedIds.has(habit.id)) row.done++
      else row.misses[weekday]++
    }
  }
  return {
    rows: rows.filter(row => row.total).sort((a, b) => a.done / a.total - b.done / b.total),
    rate: total ? Math.round(100 * done / total) : null,
    completeDays,
  }
}

export function insights(habits: Habit[], checkins: Checkin[], today: string) {
  const start = addDays(today, -28)
  const { rows, rate, completeDays } = period(habits, checkins, start, today)
  const previous = period(habits, checkins, addDays(start, -28), today).rate
  const candidate = rows.filter(({ habit, total, done }) =>
    !habit.removed_on && total >= 4 && done / total < 0.75
  ).sort((a, b) => (b.total - b.done) - (a.total - a.done))[0]

  let suggestion = null
  if (candidate) {
    const { habit, misses, done, total } = candidate
    const schedule = cadenceOn(habit, today)
    const source = misses.findIndex((count, i) => count === Math.max(...misses) && count >= 3 && schedule.includes(i))
    const target = weekdays.map((_, i) => i)
      .filter(i => !schedule.includes(i) && completeDays[i] >= 3)
      .sort((a, b) => completeDays[b] - completeDays[a])[0]
    const scheduled = source >= 0 && target !== undefined
    suggestion = scheduled ? {
      title: `Try moving “${habit.name}” from ${weekdays[source]} to ${weekdays[target]}.`,
      reason: `You missed ${misses[source]} of 4 ${weekdays[source]}s and completed all planned habits on ${completeDays[target]} of 4 ${weekdays[target]}s.`,
    } : {
      title: `Try a smaller version of “${habit.name}” on busy days.`,
      reason: `You completed it ${done} of ${total} times in the last four weeks.`,
    }
  }
  return { start, end: addDays(today, -1), rate, previous, rows, suggestion }
}
