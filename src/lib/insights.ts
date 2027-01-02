import { addDays, cadenceOn, dateFromKey, dayProgress, type Habit, type Checkin } from './dates'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function period(habits: Habit[], checkins: Checkin[], start: string, today: string) {
  const groups = new Map<string, { habit: Habit; done: number; total: number; misses: number[]; schedule: Set<number> }>()
  for (const habit of habits) {
    const name = habit.name.trim()
    const key = name.toLowerCase()
    const row = groups.get(key) ?? {
      habit: { ...habit, name }, done: 0, total: 0, misses: Array<number>(7).fill(0), schedule: new Set<number>()
    }
    if (!habit.removed_on) {
      row.habit = { ...habit, name }
      for (const weekday of cadenceOn(habit, today)) row.schedule.add(weekday)
    }
    groups.set(key, row)
  }
  const completeDays = Array<number>(7).fill(0)
  let done = 0
  let total = 0
  for (let i = 0; i < 28; i++) {
    const day = addDays(start, i)
    const weekday = dateFromKey(day).getUTCDay()
    const progress = dayProgress(habits, checkins, day, today)
    // Overlapping copies share one planned day and either check-in counts.
    const planned = new Map<string, boolean>()
    for (const habit of progress.planned) {
      const key = habit.name.trim().toLowerCase()
      planned.set(key, planned.get(key) || progress.completedIds.has(habit.id))
    }
    total += planned.size
    if (planned.size && [...planned.values()].every(Boolean)) completeDays[weekday]++
    for (const [key, completed] of planned) {
      const row = groups.get(key)!
      row.total++
      if (completed) {
        row.done++
        done++
      }
      else row.misses[weekday]++
    }
  }
  return {
    rows: [...groups.values()].filter(row => row.total).sort((a, b) => a.done / a.total - b.done / b.total),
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
    const schedule = [...candidate.schedule]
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
