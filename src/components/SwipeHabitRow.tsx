import { ArrowRight, Check } from 'lucide-react'
import { useEffect, useRef, type PointerEvent } from 'react'
import type { Habit } from '../lib/dates'

type Props = { habit: Habit; done: boolean; busy: boolean; onChange: (done: boolean) => void }
type Gesture = { pointerId: number; startX: number; startY: number; travel: number; wasDone: boolean }

export default function SwipeHabitRow({ habit, done, busy, onChange }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const frame = useRef<number | null>(null)
  const settleTimer = useRef<number | null>(null)
  const pendingProgress = useRef(done ? 1 : 0)

  useEffect(() => {
    if (!gesture.current) row.current?.style.removeProperty('--row-progress')
  }, [done])
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    if (settleTimer.current !== null) clearTimeout(settleTimer.current)
  }, [])

  function paint(progress: number) {
    const element = row.current
    if (!element) return
    element.style.setProperty('--row-progress', String(progress))
    element.classList.toggle('swipe-habit--filling', !done && progress >= .65)
    element.classList.toggle('swipe-habit--unfilling', done && progress < .55)
  }

  function draw(progress: number) {
    pendingProgress.current = progress
    if (frame.current !== null) return
    frame.current = requestAnimationFrame(() => {
      frame.current = null
      paint(pendingProgress.current)
    })
  }

  function progressAt(event: PointerEvent<HTMLDivElement>, active: Gesture): number {
    const distance = (event.clientX - active.startX) / active.travel
    return active.wasDone ? Math.max(0, Math.min(1, 1 + distance)) : Math.max(0, Math.min(1, distance))
  }

  function settle(target: number) {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    row.current?.classList.remove('swipe-habit--tracking')
    paint(target)
    if (settleTimer.current !== null) clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => {
      row.current?.style.removeProperty('--row-progress')
      row.current?.classList.remove('swipe-habit--filling', 'swipe-habit--unfilling')
      settleTimer.current = null
    }, 220)
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current
    if (!active || active.pointerId !== event.pointerId) return
    const progress = progressAt(event, active)
    const complete = !busy && (active.wasDone ? progress <= .35 : progress >= .65)
    gesture.current = null
    settle(complete ? (active.wasDone ? 0 : 1) : (active.wasDone ? 1 : 0))
    if (complete) onChange(!active.wasDone)
  }

  function cancel() {
    const active = gesture.current
    if (!active) return
    gesture.current = null
    settle(active.wasDone ? 1 : 0)
  }

  return <div
    ref={row}
    className={`swipe-habit ${done ? 'swipe-habit--done' : ''}`}
    role="button"
    tabIndex={busy ? -1 : 0}
    aria-label={`${habit.name}. ${done ? 'Completed. Swipe left or press Left Arrow to undo' : 'Not complete. Swipe right or press Right Arrow to complete'}`}
    aria-pressed={done}
    aria-disabled={busy}
    onPointerDown={event => {
      if (busy) return
      if (settleTimer.current !== null) clearTimeout(settleTimer.current)
      settleTimer.current = null
      const travel = Math.min(200, Math.max(130, event.currentTarget.clientWidth * .55))
      gesture.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, travel, wasDone: done }
      row.current?.classList.add('swipe-habit--tracking')
      paint(done ? 1 : 0)
      event.currentTarget.setPointerCapture(event.pointerId)
    }}
    onPointerMove={event => {
      const active = gesture.current
      if (!active || active.pointerId !== event.pointerId) return
      const dx = event.clientX - active.startX
      const dy = event.clientY - active.startY
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { cancel(); return }
      draw(progressAt(event, active))
    }}
    onPointerUp={end}
    onPointerCancel={cancel}
    onKeyDown={event => {
      if (busy) return
      if (!done && (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onChange(true) }
      if (done && event.key === 'ArrowLeft') { event.preventDefault(); onChange(false) }
    }}
  >
    <span className="swipe-habit__emoji" aria-hidden="true">{habit.emoji || '✨'}</span>
    <span className="swipe-habit__copy"><strong>{habit.name}</strong><small>{done ? 'Swipe left to undo' : 'Swipe right to complete'}</small></span>
    <span className="swipe-habit__action" aria-hidden="true"><ArrowRight className="swipe-habit__arrow" size={24} strokeWidth={2.5} /><Check className="swipe-habit__check" size={27} strokeWidth={3} /></span>
  </div>
}
