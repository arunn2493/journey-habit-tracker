export type Habit = {
  id: string
  user_id: string
  name: string
  start_date: string
  removed_on: string | null
  created_at: string
  updated_at: string
}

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

export function addDays(key: string, days: number): string {
  const date = dateFromKey(key)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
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
  return addDays(key, -(day === 0 ? 6 : day - 1))
}

export function datesInMonth(month: string): string[] {
  const [year, monthNumber] = month.split('-').map(Number)
  const count = new Date(Date.UTC(year, monthNumber, 0, 12)).getUTCDate()
  return Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
}

export function plannedHabits(habits: Habit[], day: string): Habit[] {
  return habits.filter(habit => habit.start_date <= day && (!habit.removed_on || day < habit.removed_on))
}

export function dayProgress(habits: Habit[], checkins: Checkin[], day: string, today: string) {
  const planned = plannedHabits(habits, day)
  const completedIds = new Set(checkins.filter(checkin => checkin.day === day).map(checkin => checkin.habit_id))
  const done = planned.filter(habit => completedIds.has(habit.id)).length
  const total = planned.length
  const status: DayStatus = day > today ? 'future' : total === 0 ? 'empty' : done === total ? 'complete' : done === 0 ? 'missed' : 'partial'
  return { planned, completedIds, done, total, status }
}

export function formatDate(key: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options }).format(dateFromKey(key))
}

export function friendlyDate(key: string): string {
  return formatDate(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}
