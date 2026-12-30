export type Habit = {
  id: string
  user_id: string
  name: string
  emoji?: string
  cadence_history?: CadenceRevision[]
  change_log?: HabitChange[]
  start_date: string
  removed_on: string | null
  created_at: string
  updated_at: string
}

export type HabitChange = {
  changed_at: string
  day: string
  kind: 'created' | 'name' | 'emoji' | 'schedule' | 'removed'
  from?: string
  to?: string
  effective_from?: string
}

export type CadenceRevision = {
  effective_from: string
  weekdays: number[]
  changed_on: string
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

export type Checkin = {
  habit_id: string
  user_id: string
  day: string
  completed_at: string
}

export type DayStatus = 'future' | 'empty' | 'missed' | 'partial' | 'complete'

export function dateKeyInZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export function dateFromKey(key: string): Date {
  return new Date(`${key}T12:00:00Z`)
}

export function formatDayHeading(key: string): string {
  return formatDate(key, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()
}

export function addDays(key: string, days: number): string {
  const date = dateFromKey(key)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function canEditDay(day: string, today: string): boolean {
  return day >= addDays(today, -2) && day <= today
}

export function isScheduledDate(key: string, weekdays: number[], earliest: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key < earliest) return false
  const date = dateFromKey(key)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === key && weekdays.includes(date.getUTCDay())
}

export function nextScheduledDate(start: string, weekdays: number[]): string | null {
  if (!weekdays.length) return null
  for (let offset = 0; offset < 7; offset += 1) {
    const key = addDays(start, offset)
    if (weekdays.includes(dateFromKey(key).getUTCDay())) return key
  }
  return null
}

export function monthKey(key: string): string {
  return key.slice(0, 7)
}

export function shiftMonth(key: string, months: number): string {
  const [year, month] = key.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + months, 1, 12))
  return date.toISOString().slice(0, 7)
}

export function startOfWeek(key: string): string {
  const day = dateFromKey(key).getUTCDay()
  return addDays(key, -day)
}

export function datesInMonth(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, monthNumber, 0, 12)).getUTCDate()
  return Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

export function plannedHabits(habits: Habit[], day: string): Habit[] {
  const weekday = dateFromKey(day).getUTCDay()
  return habits.filter(habit => {
    if (habit.start_date > day || (habit.removed_on && day >= habit.removed_on)) return false
    return cadenceOn(habit, day).includes(weekday)
  })
}

export function sortHabitsByOrder(habits: Habit[], order: string[] = []): Habit[] {
  const positions = new Map(order.map((id, index) => [id, index]))
  return [...habits].sort((a, b) => {
    const aPosition = positions.get(a.id)
    const bPosition = positions.get(b.id)
    if (aPosition !== undefined && bPosition !== undefined) return aPosition - bPosition
    if (aPosition !== undefined) return -1
    if (bPosition !== undefined) return 1
    return a.created_at.localeCompare(b.created_at)
  })
}

export function reorderTodayHabits(habits: Habit[], day: string, id: string, targetIndex: number): Habit[] {
  const todayIds = plannedHabits(habits, day).map(habit => habit.id)
  const from = todayIds.indexOf(id)
  if (from < 0 || targetIndex < 0 || targetIndex >= todayIds.length || from === targetIndex) return habits
  todayIds.splice(from, 1)
  todayIds.splice(targetIndex, 0, id)
  const todaySet = new Set(todayIds)
  const byId = new Map(habits.map(habit => [habit.id, habit]))
  let index = 0
  return habits.map(habit => todaySet.has(habit.id) ? byId.get(todayIds[index++])! : habit)
}

export function cadenceOn(habit: Habit, day: string): number[] {
  const revisions = habit.cadence_history || []
  let selected = EVERY_DAY
  for (const revision of revisions) {
    if (revision.effective_from <= day) selected = revision.weekdays
  }
  return selected
}

export function sameWeekdays(left: number[], right: number[]): boolean {
  return left.length === right.length && left.every(day => right.includes(day))
}

export function cadenceTimeline(habit: Habit): CadenceRevision[] {
  const revisions = habit.cadence_history?.length
    ? [...habit.cadence_history].sort((left, right) => left.effective_from.localeCompare(right.effective_from))
    : [{ effective_from: habit.start_date, weekdays: EVERY_DAY, changed_on: habit.start_date }]
  const distinct: CadenceRevision[] = []
  for (const revision of revisions) {
    if (sameWeekdays(distinct.at(-1)?.weekdays || [], revision.weekdays)) continue
    distinct.push(revision)
  }
  return distinct
}

export function cadenceChanges(habit: Habit): CadenceRevision[] {
  return cadenceTimeline(habit).slice(1)
}

export function historicalChanges(habit: Habit): HabitChange[] {
  const saved = [...(habit.change_log || [])]
  const timeline = cadenceTimeline(habit)
  if (!saved.some(change => change.kind === 'created')) saved.push({ kind: 'created', day: timeline[0]?.changed_on || habit.start_date, changed_at: habit.created_at, to: describeWeekdays(timeline[0]?.weekdays || EVERY_DAY) })
  timeline.slice(1).forEach((revision, index) => {
    const to = describeWeekdays(revision.weekdays)
    if (!saved.some(change => change.kind === 'schedule' && change.day === revision.changed_on && change.to === to)) saved.push({ kind: 'schedule', day: revision.changed_on, changed_at: `${revision.changed_on}T12:00:00Z`, from: describeWeekdays(timeline[index].weekdays), to, effective_from: revision.effective_from })
  })
  if (habit.removed_on && !saved.some(change => change.kind === 'removed')) saved.push({ kind: 'removed', day: habit.removed_on, changed_at: `${habit.removed_on}T12:00:00Z` })
  return saved
}

export function describeWeekdays(weekdays: number[]): string {
  if (weekdays.length === 7) return 'every day'
  return weekdays.map(day => WEEKDAYS[day]).join(', ')
}

export function dayProgress(habits: Habit[], checkins: Checkin[], day: string, today: string) {
  const planned = plannedHabits(habits, day)
  const completedIds = new Set(checkins.filter(checkin => checkin.day === day).map(checkin => checkin.habit_id))
  const done = planned.filter(habit => completedIds.has(habit.id)).length
  const total = planned.length
  const status: DayStatus = day > today ? 'future' : total === 0 ? 'empty' : done === total ? 'complete' : done === 0 ? 'missed' : 'partial'
  return { planned, completedIds, done, total, status }
}

export function streaks(habits: Habit[], checkins: Checkin[], today: string) {
  const byDay = new Map<string, Checkin[]>()
  let first = today
  for (const item of checkins) {
    if (item.day > today) continue
    if (item.day < first) first = item.day
    const entries = byDay.get(item.day) ?? []
    entries.push(item)
    byDay.set(item.day, entries)
  }

  let current = 0
  let best = 0
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const { status } = dayProgress(habits, byDay.get(day) ?? [], day, today)
    if (status === 'complete') {
      current += 1
      best = Math.max(current, best)
    } else if (day < today && status !== 'empty') {
      current = 0
    }
  }
  return { current, best }
}

export function completesToday(habits: Habit[], checkins: Checkin[], today: string, habitId: string): boolean {
  const { planned, completedIds, done, total } = dayProgress(habits, checkins, today, today)
  return total > 0 && done === total - 1 && planned.some(habit => habit.id === habitId && !completedIds.has(habitId))
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(dateFromKey(key))
}

export function friendlyDate(key: string): string {
  return formatDate(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}
