import { useEffect, type CSSProperties } from 'react'
import { X } from 'lucide-react'

const confetti = [
  [-64, -68, -42], [-42, -92, 24], [-18, -74, -15], [12, -96, 35],
  [36, -70, -35], [65, -87, 48], [-76, -33, 20], [77, -37, -22],
  [-51, -112, 31], [48, -112, -31], [-10, -116, 52], [18, -55, -47],
]

type Props = { name: string; aboveNav: boolean; onClose: () => void }

export default function CompletionCelebration({ name, aboveNav, onClose }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3000)
    return () => window.clearTimeout(timer)
  }, [onClose])

  const greeting = name.trim() ? `You did it, ${name.trim()}!` : 'You did it!'
  return <div className={`celebration ${aboveNav ? 'celebration--above-nav' : ''}`} role="status" aria-live="polite">
    <div className="celebration__popper" aria-hidden="true">🎉
      {confetti.map(([x, y, rotation], index) => <span key={index} className="celebration__confetti" style={{ '--dx': `${x}px`, '--dy': `${y}px`, '--rotation': `${rotation}deg`, '--delay': `${index * 24}ms` } as CSSProperties} />)}
    </div>
    <div className="celebration__copy"><strong>{greeting}</strong><span>Every habit, done. Keep this momentum going!</span></div>
    <button type="button" className="celebration__close" aria-label="Dismiss celebration" onClick={onClose}><X size={19} /></button>
  </div>
}
