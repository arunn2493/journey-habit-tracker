import { initializeApp } from 'firebase/app'
import { deleteUser, getAuth, GoogleAuthProvider, reauthenticateWithPopup } from 'firebase/auth'
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { cadenceOn, canEditDay, dateKeyInZone, describeWeekdays, historicalChanges, nextScheduledDate, sameWeekdays, type Checkin, type Habit, type HabitChange } from './dates'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'setup-required',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'setup-required.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'setup-required',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || 'setup-required',
}

export const firebaseReady = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID)
const app = initializeApp(config)
export const auth = getAuth(app)
export const db = getFirestore(app)

export type Profile = {
  id: string
  display_name: string
  time_zone: string
  time_zone_mode: 'auto' | 'manual'
  completion_symbol?: 'star' | 'chain'
  habit_order?: string[]
}

function userRoot(uid: string) { return doc(db, 'users', uid) }
function habitCollection(uid: string) { return collection(db, 'users', uid, 'habits') }
function checkinCollection(uid: string) { return collection(db, 'users', uid, 'checkins') }
function cleanError(error: unknown): Error { return error instanceof Error ? error : new Error('Could not save changes') }

export async function loadProfile(uid: string): Promise<Profile> {
  const reference = userRoot(uid)
  const result = await getDoc(reference)
  if (result.exists()) return { id: uid, ...(result.data() as Omit<Profile, 'id'>) }
  const user = auth.currentUser
  const profile: Profile = {
    id: uid,
    display_name: user?.displayName || '',
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    time_zone_mode: 'auto',
  }
  await setDoc(reference, { display_name: profile.display_name, time_zone: profile.time_zone, time_zone_mode: profile.time_zone_mode, created_at: serverTimestamp() })
  return profile
}

export async function loadRecords(uid: string, timeZone: string): Promise<{ habits: Habit[]; checkins: Checkin[]; today: string }> {
  const [habitDocs, checkinDocs] = await Promise.all([getDocs(habitCollection(uid)), getDocs(checkinCollection(uid))])
  const habits = habitDocs.docs.map(item => ({ id: item.id, user_id: uid, ...item.data() } as Habit)).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const checkins = checkinDocs.docs.map(item => ({ user_id: uid, ...item.data() } as Checkin))
  return { habits, checkins, today: dateKeyInZone(new Date(), timeZone) }
}

export async function saveProfile(uid: string, displayName: string, timeZone: string, mode: 'auto' | 'manual'): Promise<void> {
  if (displayName.trim().length > 80) throw new Error('Display name is too long')
  await updateDoc(userRoot(uid), { display_name: displayName.trim(), time_zone: timeZone, time_zone_mode: mode })
}

export async function saveSymbol(uid: string, symbol: 'star' | 'chain') {
  await updateDoc(userRoot(uid), { completion_symbol: symbol })
}

export async function saveHabitOrder(uid: string, order: string[]): Promise<void> {
  if (auth.currentUser?.uid !== uid) throw new Error('Please sign in again.')
  if (new Set(order).size !== order.length) throw new Error('Could not save that order')
  await updateDoc(userRoot(uid), { habit_order: order })
}

export async function addHabit(uid: string, name: string, emoji: string, weekdays: number[], today: string, timeZone: string): Promise<Habit> {
  if (auth.currentUser?.uid !== uid) throw new Error('Please sign in again.')
  if (today !== dateKeyInZone(new Date(), timeZone)) throw new Error('The date changed. Please try again.')
  const clean = name.trim()
  if (!clean || clean.length > 80) throw new Error('Use a name of 1 to 80 characters')
  if (!emoji || emoji.length > 16) throw new Error('Choose one emoji')
  if (!validWeekdays(weekdays)) throw new Error('Choose at least one weekday')
  const startDate = nextScheduledDate(today, weekdays)!
  const reference = doc(habitCollection(uid))
  const now = new Date().toISOString()
  const record: Omit<Habit, 'id' | 'user_id'> = { name: clean, emoji, cadence_history: [{ effective_from: startDate, weekdays, changed_on: today }], change_log: [{ changed_at: now, day: today, kind: 'created', to: describeWeekdays(weekdays) }], start_date: startDate, removed_on: null, created_at: now, updated_at: now }
  await setDoc(reference, record)
  return { ...record, id: reference.id, user_id: uid }
}

function validWeekdays(days: number[]): boolean {
  return days.length > 0 && days.length <= 7 && new Set(days).size === days.length && days.every(day => Number.isInteger(day) && day >= 0 && day <= 6)
}

export async function updateHabit(uid: string, id: string, name: string, emoji: string, weekdays: number[], today: string): Promise<void> {
  const profile = await loadProfile(uid)
  if (today !== dateKeyInZone(new Date(), profile.time_zone)) throw new Error('The date changed. Please try again.')
  const clean = name.trim()
  if (!clean || clean.length > 80) throw new Error('Use a name of 1 to 80 characters')
  if (!emoji || emoji.length > 16) throw new Error('Choose one emoji')
  if (!validWeekdays(weekdays)) throw new Error('Choose at least one weekday')
  const reference = doc(habitCollection(uid), id)
  const result = await getDoc(reference)
  if (!result.exists() || result.data().removed_on) throw new Error('Habit not found')
  const old = result.data() as Habit
  const history = old.cadence_history || [{ effective_from: old.start_date, weekdays: [0, 1, 2, 3, 4, 5, 6], changed_on: old.start_date }]
  const current = cadenceOn(old, old.start_date > today ? old.start_date : today)
  const scheduleChanged = !sameWeekdays(current, weekdays)
  const now = new Date().toISOString()
  const changes: HabitChange[] = historicalChanges(old)
  if (old.name !== clean) changes.push({ changed_at: now, day: today, kind: 'name', from: old.name, to: clean })
  if ((old.emoji || '✨') !== emoji) changes.push({ changed_at: now, day: today, kind: 'emoji', from: old.emoji || '✨', to: emoji })
  if (scheduleChanged) changes.push({ changed_at: now, day: today, kind: 'schedule', from: describeWeekdays(current), to: describeWeekdays(weekdays) })
  let nextHistory = history
  let startDate = old.start_date
  if (scheduleChanged) {
    if (old.start_date > today) {
      startDate = nextScheduledDate(today, weekdays)!
      nextHistory = [{ effective_from: startDate, weekdays, changed_on: today }]
    } else {
      nextHistory = [...history.filter(revision => revision.effective_from < today), { effective_from: today, weekdays, changed_on: today }]
    }
  }
  await updateDoc(reference, { name: clean, emoji, cadence_history: nextHistory, change_log: changes, start_date: startDate, updated_at: now })
}

export async function removeHabit(uid: string, id: string, today: string, timeZone: string): Promise<void> {
  if (today !== dateKeyInZone(new Date(), timeZone)) throw new Error('The date changed. Please try again.')
  const reference = doc(habitCollection(uid), id)
  const existing = await getDoc(reference)
  if (!existing.exists() || existing.data().removed_on) throw new Error('Habit not found')
  const now = new Date().toISOString()
  const old = existing.data() as Habit
  const batch = writeBatch(db)
  batch.update(reference, { removed_on: today, change_log: [...historicalChanges(old), { changed_at: now, day: today, kind: 'removed' }], updated_at: now })
  batch.delete(doc(checkinCollection(uid), `${id}_${today}`))
  await batch.commit()
}

export async function setRecentCheckin(uid: string, id: string, done: boolean, day: string, today: string, timeZone: string): Promise<void> {
  if (auth.currentUser?.uid !== uid) throw new Error('Please sign in again.')
  if (today !== dateKeyInZone(new Date(), timeZone)) throw new Error('The date changed. Please try again.')
  if (!canEditDay(day, today)) throw new Error('This date can no longer be edited.')
  const reference = doc(checkinCollection(uid), `${id}_${day}`)
  if (done) await setDoc(reference, { habit_id: id, day, completed_at: new Date().toISOString() })
  else await deleteDoc(reference)
}

export async function deleteAccount(uid: string): Promise<void> {
  const user = auth.currentUser
  if (!user || user.uid !== uid || !user.email) throw new Error('Sign in required')
  await reauthenticateWithPopup(user, new GoogleAuthProvider())
  try {
    for (const group of [checkinCollection(uid), habitCollection(uid)]) {
      const snapshot = await getDocs(group)
      for (let start = 0; start < snapshot.docs.length; start += 450) {
        const batch = writeBatch(db)
        snapshot.docs.slice(start, start + 450).forEach(item => batch.delete(item.ref))
        await batch.commit()
      }
    }
    await deleteDoc(userRoot(uid))
    await deleteUser(user)
  } catch (cause) { throw cleanError(cause) }
}
