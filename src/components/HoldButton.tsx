import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Check } from 'lucide-react'

const HOLD_MS = 700

type Props = {
  name: string
  done: boolean
  busy: boolean
  onChange: (done: boolean) => void
}

export default function HoldButton({ name, done, busy, onChange }: Props) {
  const [progress, setProgress] = useState(0)
  const frame = useRef<number | null>(null)
  const started = useRef(0)
  const fired = useRef(false)

  function cancel() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    started.current = 0
    if (!fired.current) setProgress(0)
  }

  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
  }, [])

  function tick(now: number) {
    const fraction = Math.min((now - started.current) / HOLD_MS, 1)
    setProgress(fraction)
    if (fraction >= 1) {
      fired.current = true
      frame.current = null
      onChange(true)
      window.setTimeout(() => { setProgress(0); fired.current = false }, 350)
      return
    }
    frame.current = requestAnimationFrame(tick)
  }

  function start() {
    if (done || busy || started.current) return
    fired.current = false
    started.current = performance.now()
    frame.current = requestAnimationFrame(tick)
  }

  return (
    <button
      type="button"
      className={`hold-button ${done ? 'is-done' : ''} ${progress ? 'is-holding' : ''}`}
      style={{ '--hold-progress': `${progress * 100}%` } as CSSProperties}
      aria-label={done ? `Undo completion of ${name}` : `Press and hold to complete ${name}`}
      aria-pressed={done}
      disabled={busy}
      onPointerDown={event => {
        if (done) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        start()
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDown={event => {
        if (!done && (event.key === ' ' || event.key === 'Enter')) {
          event.preventDefault()
          start()
        }
      }}
      onKeyUp={event => {
        if (event.key === ' ' || event.key === 'Enter') cancel()
      }}
      onClick={() => { if (done && !busy) onChange(false) }}
      onContextMenu={event => event.preventDefault()}
    >
      <span className="hold-button__inner">
        {done ? <Check size={27} strokeWidth={3.5} aria-hidden /> : <span>Hold<br />to fill</span>}
      </span>
    </button>
  )
}
