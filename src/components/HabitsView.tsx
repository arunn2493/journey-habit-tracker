import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Habit } from '../lib/dates'
import { formatDate } from '../lib/dates'
import { addHabit, removeHabit, renameHabit } from '../lib/firebase'

type Props = { uid: string; habits: Habit[]; today: string; onRefresh: () => Promise<void>; formRequest: 'add' | null; onClearRequest: () => void }

export default function HabitsView({ uid, habits, today, onRefresh, formRequest, onClearRequest }: Props) {
  const [editing, setEditing] = useState<Habit | 'add' | null>(null)
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState(today)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [removeTarget, setRemoveTarget] = useState<Habit | null>(null)

  const active = habits.filter(habit => !habit.removed_on)
  const removed = habits.filter(habit => habit.removed_on)

  function openAdd() {
    setEditing('add'); setName(''); setStartDate(today); setError(''); onClearRequest()
  }
  function openEdit(habit: Habit) {
    setEditing(habit); setName(habit.name); setError(''); onClearRequest()
  }
  useEffect(() => {
    if (formRequest === 'add') {
      setEditing('add')
      setName('')
      setStartDate(today)
      setError('')
      onClearRequest()
    }
  }, [formRequest, today, onClearRequest])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!editing) return
    setBusy(true); setError('')
    try {
      if (editing === 'add') await addHabit(uid, name, startDate, today)
      else await renameHabit(uid, editing.id, name)
      await onRefresh()
      setEditing(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save habit') }
    finally { setBusy(false) }
  }

  async function remove() {
    if (!removeTarget) return
    setBusy(true); setError('')
    try { await removeHabit(uid, removeTarget.id, today); await onRefresh(); setRemoveTarget(null); setEditing(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not remove habit') }
    finally { setBusy(false) }
  }

  if (editing) return (
    <section className="screen habit-form-screen">
      <button type="button" className="text-back" onClick={() => { setEditing(null); onClearRequest() }}><ArrowLeft size={21} /> Back to habits</button>
      <h1>{editing === 'add' ? 'Add habit' : 'Edit habit'}</h1>
      <form className="form-stack habit-form" onSubmit={save}>
        <label className="field"><span>Habit name</span><input value={name} onChange={event => setName(event.target.value)} maxLength={80} placeholder="e.g. Read for 20 minutes" required autoFocus /></label>
        {editing === 'add' ? <label className="field"><span>Start tracking</span><input type="date" min={today} value={startDate} onChange={event => setStartDate(event.target.value)} required /></label> : <div className="field static-field"><span>Started tracking</span><strong>{formatDate(editing.start_date, { month: 'long', day: 'numeric', year: 'numeric' })}</strong><small>Start dates stay fixed so past progress does not change.</small></div>}
        <div className="form-info"><strong>Daily habit</strong><p>This habit repeats every day from its start date.</p></div>
        {error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save habit'}</button>
        {editing !== 'add' ? <button className="danger-text-button" type="button" onClick={() => setRemoveTarget(editing)}><Trash2 size={18} /> Remove habit</button> : null}
      </form>
      {removeTarget ? <div className="modal-backdrop" role="presentation"><div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-title"><h2 id="remove-title">Remove {removeTarget.name}?</h2><p>It will stop appearing from today. Your past progress will stay in the calendar.</p>{error ? <p role="alert" className="form-message form-message--error">{error}</p> : null}<div className="dialog-actions"><button className="outline-button" onClick={() => setRemoveTarget(null)} disabled={busy}>Cancel</button><button className="danger-button" onClick={remove} disabled={busy}>{busy ? 'Removing…' : 'Remove habit'}</button></div></div></div> : null}
    </section>
  )

  return (
    <section className="screen habits-screen">
      <div className="habits-head"><h1>Habits</h1><p>Make room for the routines that matter.</p></div>
      {active.length ? <div className="manage-list">{active.map((habit, index) => <div className="manage-row" key={habit.id}><span className={`habit-monogram monogram-${index % 4}`}>{habit.name.charAt(0).toUpperCase()}</span><div><strong>{habit.name}</strong><span>{habit.start_date > today ? `Starts ${formatDate(habit.start_date, { month: 'short', day: 'numeric' })}` : 'Daily · Active'}</span></div><button type="button" className="icon-button" aria-label={`Edit ${habit.name}`} onClick={() => openEdit(habit)}><Pencil size={21} /></button></div>)}</div> : <div className="empty-state"><span className="empty-state__mark">✳</span><h3>No active habits yet</h3><p>Add one to begin your journey.</p></div>}
      <button type="button" className="primary-button add-habit-wide" onClick={openAdd}><Plus size={23} /> Add habit</button>
      {removed.length ? <div className="removed-habits"><h2>Past habits</h2>{removed.map(habit => <div className="past-habit" key={habit.id}><strong>{habit.name}</strong><span>Removed {formatDate(habit.removed_on!, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>)}</div> : null}
    </section>
  )
}
