import { Check, ArrowRight } from 'lucide-react'
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Habit } from '../lib/dates'

type Props = { habit: Habit; done: boolean; busy: boolean; onChange: (done: boolean) => void }

export default function SwipeHabitRow({ habit, done, busy, onChange }: Props) {
  const [drag, setDrag] = useState<number | null>(null)
  const startX = useRef<number | null>(null)
  const pointerId = useRef<number | null>(null)
  const dragValue = useRef<number | null>(null)
  const fraction = drag ?? (done ? 1 : 0)

  function move(event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId || startX.current === null) return
    const distance = event.clientX - startX.current
    const travel = Math.max(event.currentTarget.clientWidth - 68, 120)
    const next = done ? Math.max(0, 1 + Math.min(distance, 0) / travel) : Math.min(1, Math.max(distance, 0) / travel)
    dragValue.current = next
    setDrag(next)
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) return
    if (!busy && dragValue.current !== null && (done ? dragValue.current <= .35 : dragValue.current >= .65)) onChange(!done)
    pointerId.current = null
    startX.current = null
    dragValue.current = null
    setDrag(null)
  }

  return <div
    className={`swipe-habit ${done ? 'swipe-habit--done' : ''} ${drag !== null ? 'swipe-habit--dragging' : ''} ${done && drag !== null && drag < .55 ? 'swipe-habit--unfilling' : ''}`}
    style={{ '--row-fill': `${fraction * 100}%` } as CSSProperties}
    role="button"
    tabIndex={busy ? -1 : 0}
    aria-label={`${habit.name}. ${done ? 'Completed. Swipe left or press Left Arrow to undo' : 'Not complete. Swipe right or press Right Arrow to complete'}`}
    aria-pressed={done}
    aria-disabled={busy}
    onPointerDown={event => {
      if (busy) return
      pointerId.current = event.pointerId
      startX.current = event.clientX
      dragValue.current = done ? 1 : 0
      setDrag(done ? 1 : 0)
      event.currentTarget.setPointerCapture(event.pointerId)
    }}
    onPointerMove={move}
    onPointerUp={end}
    onPointerCancel={() => { pointerId.current = null; startX.current = null; dragValue.current = null; setDrag(null) }}
    onKeyDown={event => {
      if (busy) return
      if (!done && (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onChange(true) }
      if (done && event.key === 'ArrowLeft') { event.preventDefault(); onChange(false) }
    }}
  >
    <span className="swipe-habit__emoji" aria-hidden="true">{habit.emoji || '✨'}</span>
    <span className="swipe-habit__copy"><strong>{habit.name}</strong><small>{done ? 'Swipe left to undo' : 'Swipe right to complete'}</small></span>
    <span className="swipe-habit__action" aria-hidden="true">{done || fraction >= .65 ? <Check size={27} strokeWidth={3} /> : <ArrowRight size={24} strokeWidth={2.5} />}</span>
  </div>
}
