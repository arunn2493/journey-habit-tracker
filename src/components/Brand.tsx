export function BrandMark({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="47" cy="17" r="9" fill="#F27A2D" />
    <path d="M8 50c9-9 16-12 23-10 6 2 8-1 10-8l3-10" stroke="#4B783F" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="m36 26 8-4 5 8" stroke="#4B783F" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export default function Brand({ compact = false, onHome }: { compact?: boolean; onHome?: () => void }) {
  const content = <><BrandMark /><span>Journey</span></>
  return onHome ? <button type="button" className={`brand brand-button ${compact ? 'brand--compact' : ''}`} onClick={onHome} aria-label="Journey, go to Today">{content}</button> : <span className={`brand ${compact ? 'brand--compact' : ''}`}>{content}</span>
}
