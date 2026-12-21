import { ArrowLeft, History, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Habit } from '../lib/dates'
import { EVERY_DAY, WEEKDAYS, addDays, cadenceChanges, cadenceOn, describeWeekdays, formatDate, isScheduledDate, nextScheduledDate, sameWeekdays } from '../lib/dates'
import { addHabit, removeHabit, updateHabit } from '../lib/firebase'
import ScheduleHistory from './ScheduleHistory'

const EMOJIS = '💧 📚 🏃 🧘 💪 🚶 🚴 🏊 🏋️ 🧎 🧠 ✍️ 📝 🎨 🎵 🎹 🎸 🎧 📖 🗣️ 🌱 🌿 🪴 ☀️ 🌅 🌙 😴 🛏️ 🚿 🪥 🧹 🧺 🍎 🥦 🥗 🍳 🥤 ☕ 🍵 🥛 💊 🩺 ❤️ 🫶 🙏 😊 😌 🐕 🐈 🐾 👨‍👩‍👧 💬 📞 💌 💻 📵 ⏰ 🎯 ✅ 🧩 ♟️ 💰 💸 🧾 🛒 👩‍🍳 🍲 🌍 ♻️ 🚗 🚌 🏡 🕯️ 🧴 🧘‍♀️ 🤸 🥊 🏀 ⚽ 🏸 🏓 🥾 🏕️ 🌻 🎬 📷 🧵'.split(' ')

type Props = { uid: string; habits: Habit[]; today: string; timeZone: string; onRefresh: () => Promise<void>; onRemoveOptimistic: (id: string) => () => void; formRequest: 'add' | null; onClearRequest: () => void }

export default function HabitsView({ uid, habits, today, timeZone, onRefresh, onRemoveOptimistic, formRequest, onClearRequest }: Props) {
  const [editing, setEditing] = useState<Habit | 'add' | null>(null)
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [effectiveDate, setEffectiveDate] = useState('')
  const [emoji, setEmoji] = useState('💧')
  const [weekdays, setWeekdays] = useState<number[]>(EVERY_DAY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [removeTarget, setRemoveTarget] = useState<Habit | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)

  const active = habits.filter(habit => !habit.removed_on)
  const removed = habits.filter(habit => habit.removed_on)
  const editingHabit = editing && editing !== 'add' ? editing : null
  const pendingRevision = editingHabit ? cadenceChanges(editingHabit).find(revision => revision.effective_from > today) : null
  const savedWeekdays = pendingRevision?.weekdays || (editingHabit ? cadenceOn(editingHabit, editingHabit.start_date > today ? editingHabit.start_date : today) : EVERY_DAY)
  const scheduleChanged = Boolean(editingHabit && (
    weekdays.length !== savedWeekdays.length || weekdays.some(day => !savedWeekdays.includes(day)) ||
    (pendingRevision && effectiveDate !== pendingRevision.effective_from)
  ))
  const earliestEffective = editingHabit && editingHabit.start_date > today ? editingHabit.start_date : addDays(today, 1)
  const validEffective = !scheduleChanged || isScheduledDate(effectiveDate, weekdays, earliestEffective)
  const suggestedDate = scheduleChanged ? nextScheduledDate(effectiveDate >= earliestEffective ? effectiveDate : earliestEffective, weekdays) : null

  function openAdd() {
    setEditing('add'); setHistoryOpen(false); setName(''); setEmoji('💧'); setWeekdays(EVERY_DAY); setStartDate(today); setEffectiveDate(''); setError(''); onClearRequest()
  }
  function openEdit(habit: Habit) {
    const next = cadenceChanges(habit).find(revision => revision.effective_from > today)
    setEditing(habit); setHistoryOpen(false); setName(habit.name); setEmoji(habit.emoji || '✨'); setWeekdays(next?.weekdays || cadenceOn(habit, habit.start_date > today ? habit.start_date : today)); setEffectiveDate(next?.effective_from || ''); setError(''); onClearRequest()
  }
  useEffect(() => {
    if (formRequest === 'add') {
      setEditing('add')
      setHistoryOpen(false)
      setName('')
      setEmoji('💧')
      setWeekdays(EVERY_DAY)
      setStartDate(today)
      setEffectiveDate('')
      setError('')
      onClearRequest()
    }
  }, [formRequest, today, onClearRequest])

  useEffect(() => {
    const back = () => { if (historyOpen) setHistoryOpen(false); else { setRemoveTarget(null); setEditing(null); onClearRequest() } }
    window.addEventListener('journey:back', back)
    return () => window.removeEventListener('journey:back', back)
  }, [historyOpen, onClearRequest])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!editing) return
    if (!validEffective) { setError('Choose an effective date on one of your selected tracking days.'); return }
    setBusy(true); setError('')
    try {
      if (editing === 'add') await addHabit(uid, name, emoji, weekdays, startDate, today)
      else await updateHabit(uid, editing.id, name, emoji, weekdays, effectiveDate, today)
      await onRefresh()
      setEditing(null)
      setHistoryOpen(false)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save habit') }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!removeTarget) return
    const id = removeTarget.id
    const rollback = onRemoveOptimistic(id)
    setBusy(true); setError(''); setRemoveTarget(null); setEditing(null)
    try { await removeHabit(uid, id, today, timeZone) }
    catch (cause) { rollback(); setError(cause instanceof Error ? cause.message : 'Could not remove habit') }
    finally { setBusy(false) }
  }

  if (editingHabit && historyOpen) return <ScheduleHistory habit={editingHabit} today={today} onBack={() => setHistoryOpen(false)} />

  if (editing) return (
    <section className="screen habit-form-screen">
      <button type="button" className="text-back" onClick={() => { setEditing(null); onClearRequest() }}><ArrowLeft size={21} /> Back to habits</button>
      <h1>{editing === 'add' ? 'Add habit' : 'Edit habit'}</h1>
      <form className="form-stack habit-form" onSubmit={save}>
        <label className="field"><span>Habit name</span><input value={name} onChange={event => setName(event.target.value)} maxLength={80} placeholder="e.g. Read for 20 minutes" required autoFocus /></label>
        <div className="field"><span>Choose an emoji</span><div className="emoji-picker" role="group" aria-label="Habit emoji">{EMOJIS.map((option, index) => <button key={`${option}-${index}`} type="button" className={emoji === option ? 'selected' : ''} aria-label={`Choose ${option}`} aria-pressed={emoji === option} onClick={() => setEmoji(option)}>{option}</button>)}</div></div>
        {editing === 'add' ? <label className="field"><span>Start tracking</span><input type="date" min={today} value={startDate} onChange={event => setStartDate(event.target.value)} required /></label> : <div className="field static-field"><span>Started tracking</span><strong>{formatDate(editing.start_date, { month: 'long', day: 'numeric', year: 'numeric' })}</strong><small>Start dates stay fixed so past progress does not change.</small></div>}
        <div className="field"><span>Track on</span><div className="weekday-picker" role="group" aria-label="Track on weekdays">{WEEKDAYS.map((day, index) => <button key={day} type="button" aria-pressed={weekdays.includes(index)} className={weekdays.includes(index) ? 'selected' : ''} onClick={() => setWeekdays(current => current.includes(index) ? current.filter(value => value !== index) : [...current, index].sort())}>{day}</button>)}</div><small>Select at least one day.</small></div>
        {editingHabit ? <>
          {scheduleChanged || pendingRevision ? <label className="field"><span>New schedule starts</span><input type="date" min={earliestEffective} value={effectiveDate} onChange={event => setEffectiveDate(event.target.value)} aria-invalid={scheduleChanged && !validEffective} required={scheduleChanged} /><small>Choose any selected weekday from {formatDate(earliestEffective, { month: 'long', day: 'numeric', year: 'numeric' })} onward.</small></label> : null}
          {scheduleChanged && !validEffective ? <p role="alert" className="form-message form-message--error">{!effectiveDate ? 'Choose when the new schedule starts.' : `That date does not match your selected days. Try ${suggestedDate ? formatDate(suggestedDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : 'a selected weekday'} or another future selected day.`}</p> : null}
          <div className="form-info"><strong>Past dates stay as they are</strong><p>Schedule changes begin on your chosen date. Name and emoji changes appear across your history.</p></div>
        </> : null}
        {error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}
        <button className="primary-button" type="submit" disabled={busy || !validEffective || weekdays.length === 0}>{busy ? 'Saving…' : 'Save habit'}</button>
        {editingHabit ? <button className="schedule-history-link" type="button" onClick={() => setHistoryOpen(true)}><History size={19} /> View schedule history</button> : null}
        {editing !== 'add' ? <button className="danger-text-button" type="button" onClick={() => setRemoveTarget(editing)}><Trash2 size={18} /> Remove habit</button> : null}
      </form>
      {removeTarget ? <div className="modal-backdrop" role="presentation"><div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-title"><h2 id="remove-title">Remove {removeTarget.name}?</h2><p>It will stop appearing from today. Your past progress will stay in the calendar.</p>{error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}<div className="dialog-actions"><button className="outline-button" onClick={() => setRemoveTarget(null)} disabled={busy}>Cancel</button><button className="danger-button" onClick={remove} disabled={busy}>{busy ? 'Removing…' : 'Remove habit'}</button></div></div></div> : null}
    </section>
  )

  return (
    <section className="screen habits-screen">
      <div className="habits-head"><h1>Habits</h1><p>Make room for the routines that matter.</p></div>
      {error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}
      {active.length ? <div className="manage-list">{active.map(habit => {
        const current = cadenceOn(habit, habit.start_date > today ? habit.start_date : today)
        const next = cadenceChanges(habit).find(revision => revision.effective_from > today && !sameWeekdays(current, revision.weekdays))
        return <div className="manage-row" key={habit.id}><span className="habit-emoji">{habit.emoji || '✨'}</span><div><strong>{habit.name}</strong><span>{habit.start_date > today ? `Starts ${formatDate(habit.start_date, { month: 'short', day: 'numeric' })} · ` : ''}{describeWeekdays(current)}</span>{next ? <span>Changes {formatDate(next.effective_from, { month: 'short', day: 'numeric' })} to {describeWeekdays(next.weekdays)}</span> : null}</div><button type="button" className="icon-button" aria-label={`Edit ${habit.name}`} onClick={() => openEdit(habit)}><Pencil size={21} /></button></div>
      })}</div> : <div className="empty-state"><span className="empty-state__mark">✳</span><h3>No active habits yet</h3><p>Add one to begin your journey.</p></div>}
      <button type="button" className="primary-button add-habit-wide" onClick={openAdd}><Plus size={23} /> Add habit</button>
      {removed.length ? <div className="removed-habits"><h2>Past habits</h2>{removed.map(habit => <div className="past-habit" key={habit.id}><strong>{habit.emoji || '✨'} {habit.name}</strong><span>Removed {formatDate(habit.removed_on!, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>)}</div> : null}
    </section>
  )
}
