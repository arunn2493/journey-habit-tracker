import { GripVertical, Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import type { Checkin, Habit } from '../lib/dates'
import { dayProgress, formatDayHeading } from '../lib/dates'
import SwipeHabitRow from './SwipeHabitRow'

type Props = {
  displayName: string
  habits: Habit[]
  checkins: Checkin[]
  today: string
  busyId: string | null
  onAdd: () => void
  onCheck: (id: string, done: boolean) => void
  onReorder: (id: string, targetIndex: number) => void
  orderBusy?: boolean
}
type ActiveDrag = { id: string; offset: number; targetIndex: number; sourceIndex: number; step: number }

export default function TodayView({ displayName, habits, checkins, today, busyId, onAdd, onCheck, onReorder, orderBusy = false }: Props) {
  const { planned, completedIds, done, total } = dayProgress(habits, checkins, today, today)
  const listRef = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ pointerId: number; id: string; startY: number; startScrollY: number; sourceIndex: number; step: number; centers: number[] } | null>(null)
  const pointerY = useRef<number | null>(null)
  const scrollFrame = useRef<number | null>(null)
  const beforeDrop = useRef<Map<string, number> | null>(null)
  const [drag, setDrag] = useState<ActiveDrag | null>(null)
  const orderKey = planned.map(habit => habit.id).join('|')

  useEffect(() => () => { if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current) }, [])
  useLayoutEffect(() => {
    const before = beforeDrop.current
    beforeDrop.current = null
    if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    listRef.current?.querySelectorAll<HTMLElement>('.today-reorder-item').forEach(item => {
      const oldTop = before.get(item.dataset.habitId || '')
      if (oldTop === undefined) return
      const distance = oldTop - item.getBoundingClientRect().top
      if (Math.abs(distance) > 1) item.animate([{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }], { duration: 210, easing: 'cubic-bezier(.2,.75,.25,1)' })
    })
  }, [orderKey])

  function capturePositions() {
    beforeDrop.current = new Map([...(listRef.current?.querySelectorAll<HTMLElement>('.today-reorder-item') || [])].map(item => [item.dataset.habitId || '', item.getBoundingClientRect().top]))
  }

  function targetIndex(clientY: number, centers: number[]): number {
    const pageY = clientY + window.scrollY
    return centers.reduce((index, center) => index + Number(pageY > center), 0)
  }

  function startReorder(event: PointerEvent<HTMLButtonElement>, id: string, sourceIndex: number) {
    if (orderBusy) return
    event.preventDefault()
    const rows = [...(listRef.current?.querySelectorAll<HTMLElement>('.today-reorder-item') || [])]
    const centers = rows.filter(item => item.dataset.habitId !== id).map(item => item.getBoundingClientRect().top + window.scrollY + item.getBoundingClientRect().height / 2)
    const step = rows[sourceIndex]?.getBoundingClientRect().height + Number.parseFloat(window.getComputedStyle(listRef.current!).rowGap || '0')
    pointer.current = { pointerId: event.pointerId, id, startY: event.clientY, startScrollY: window.scrollY, sourceIndex, step, centers }
    pointerY.current = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ id, offset: 0, targetIndex: sourceIndex, sourceIndex, step })
    scrollFrame.current = requestAnimationFrame(scrollDuringDrag)
  }

  function scrollDuringDrag() {
    const active = pointer.current
    const y = pointerY.current
    if (!active || y === null) return
    const top = 80
    const bottom = window.innerHeight - 100
    const speed = y < top ? -Math.min(13, (top - y) / 5) : y > bottom ? Math.min(13, (y - bottom) / 5) : 0
    if (speed) {
      const before = window.scrollY
      window.scrollBy(0, speed)
      if (window.scrollY !== before) setDrag({ id: active.id, offset: y - active.startY + window.scrollY - active.startScrollY, targetIndex: targetIndex(y, active.centers), sourceIndex: active.sourceIndex, step: active.step })
    }
    scrollFrame.current = requestAnimationFrame(scrollDuringDrag)
  }

  function moveReorder(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current
    if (!active || active.pointerId !== event.pointerId) return
    pointerY.current = event.clientY
    setDrag({ id: active.id, offset: event.clientY - active.startY + window.scrollY - active.startScrollY, targetIndex: targetIndex(event.clientY, active.centers), sourceIndex: active.sourceIndex, step: active.step })
  }

  function clearReorder() {
    pointer.current = null
    pointerY.current = null
    if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current)
    scrollFrame.current = null
    setDrag(null)
  }

  function endReorder(event: PointerEvent<HTMLButtonElement>) {
    const active = pointer.current
    if (!active || active.pointerId !== event.pointerId) return
    const destination = targetIndex(event.clientY, active.centers)
    if (destination !== active.sourceIndex) capturePositions()
    clearReorder()
    if (destination !== active.sourceIndex) onReorder(active.id, destination)
  }

  const others = drag ? planned.filter(habit => habit.id !== drag.id) : []
  const beforeId = drag ? others[drag.targetIndex]?.id : undefined
  const afterId = drag && !beforeId ? others.at(-1)?.id : undefined
  function shiftFor(index: number): number {
    if (!drag || planned[index].id === drag.id) return 0
    if (drag.sourceIndex < drag.targetIndex && index > drag.sourceIndex && index <= drag.targetIndex) return -drag.step
    if (drag.sourceIndex > drag.targetIndex && index >= drag.targetIndex && index < drag.sourceIndex) return drag.step
    return 0
  }
  const percentage = total ? (done / total) * 100 : 0
  const name = displayName.trim()
  const encouragement = !total
    ? 'Your next step starts whenever you’re ready.'
    : done === total
      ? 'You showed up for every habit today. Take that in.'
      : done === 0
        ? 'Start with one small step. The rest can follow.'
        : 'You’re building momentum. Keep going at your pace.'
  return (
    <section className="screen today-screen">
      <header className="today-hero">
        <p className="eyebrow">{formatDayHeading(today)}</p>
        <h1>{name ? `Hello, ${name}.` : 'Hello there.'}</h1>
        <p className="today-encouragement">{encouragement}</p>
        <p className="today-progress-copy">{total ? `${done} of ${total} complete` : 'Your journey starts here'}</p>
        <div className="progress-track" role="progressbar" aria-label="Today’s habits completed" aria-valuenow={done} aria-valuemax={total} aria-valuemin={0}>
          <div className="progress-fill" style={{ width: `${percentage}%` }} />
        </div>
      </header>
      {planned.length ? <div className="section-title-row"><h2>Habits</h2><button type="button" className="small-primary-button" onClick={onAdd}><Plus size={20} strokeWidth={2.8} /> Add habit</button></div> : null}
      {planned.length > 1 ? <p className="reorder-hint">Drag the handle to arrange your habits.</p> : null}
      {planned.length ? (
        <div className="today-list" ref={listRef}>
          {planned.map((habit, index) => {
            const isDone = completedIds.has(habit.id)
            const offset = drag?.id === habit.id ? drag.offset : shiftFor(index)
            return <div key={habit.id} data-habit-id={habit.id} className={`today-reorder-item ${drag?.id === habit.id ? 'today-reorder-item--active' : ''} ${beforeId === habit.id ? 'today-reorder-item--before' : ''} ${afterId === habit.id ? 'today-reorder-item--after' : ''}`} style={drag ? { transform: `translateY(${offset}px)` } : undefined}>
              {planned.length > 1 ? <button type="button" className="reorder-handle" aria-label={`Move ${habit.name}`} title={`Move ${habit.name}`} disabled={orderBusy} onPointerDown={event => startReorder(event, habit.id, index)} onPointerMove={moveReorder} onPointerUp={endReorder} onPointerCancel={clearReorder} onKeyDown={event => {
                if (event.key === 'ArrowUp' && index > 0) { event.preventDefault(); capturePositions(); onReorder(habit.id, index - 1) }
                if (event.key === 'ArrowDown' && index < planned.length - 1) { event.preventDefault(); capturePositions(); onReorder(habit.id, index + 1) }
              }}><GripVertical size={20} aria-hidden="true" /></button> : null}
              <SwipeHabitRow habit={habit} done={isDone} busy={busyId === habit.id} onChange={doneState => onCheck(habit.id, doneState)} />
            </div>
          })}
        </div>
      ) : (
        <div className="empty-state"><span className="empty-state__mark">✳</span><h3>{habits.some(habit => !habit.removed_on) ? 'Nothing planned today' : 'Your journey starts here'}</h3><p>{habits.some(habit => !habit.removed_on) ? 'Your habits are scheduled for other days.' : 'Choose a habit to begin making progress.'}</p><button type="button" className="outline-button" onClick={onAdd}>{habits.some(habit => !habit.removed_on) ? 'View habits' : 'Create your first habit'}</button></div>
      )}
    </section>
  )
}
