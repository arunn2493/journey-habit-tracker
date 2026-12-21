import { Check, ArrowRight } from 'lucide-react'
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Habit } from '../lib/dates'

type Props = { habit: Habit; done: boolean; busy: boolean; onChange: (done: boolean) => void }

export default function SwipeHabitRow({ habit, done, busy, onChange }: Props) {
  const [drag, setDrag] = useState<number | null>(null)
  const startX = useRef<number | null>(null)
  const pointerId = useRef<number | null>(null)
  const fraction = drag ?? (done ? 1 : 0)

  function progress(event: PointerEvent<HTMLDivElement>): number {
    const distance = event.clientX - startX.current!
    const travel = Math.min(110, Math.max(72, event.currentTarget.clientWidth * .3))
    return done ? Math.max(0, 1 + Math.min(distance, 0) / travel) : Math.min(1, Math.max(distance, 0) / travel)
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId || startX.current === null) return
    setDrag(progress(event))
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (pointerId.current !== event.pointerId) return
    const next = startX.current === null ? null : progress(event)
    pointerId.current = null
    startX.current = null
    setDrag(null)
    if (!busy && next !== null && (done ? next <= .2 : next >= .8)) onChange(!done)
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
      setDrag(done ? 1 : 0)
      event.currentTarget.setPointerCapture(event.pointerId)
    }}
    onPointerMove={move}
    onPointerUp={end}
    onPointerCancel={() => { pointerId.current = null; startX.current = null; setDrag(null) }}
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
