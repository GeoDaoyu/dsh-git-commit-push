/** The git branch mark: a trunk with its two nodes and a fork to a third. */
export function CommitGlyph() {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="none" aria-hidden="true">
      <path
        d="M5.2 3.2v9.6"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <path
        d="M5.2 9.6c0-2.2 1.7-3.4 3.6-3.4h1.6"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle cx={5.2} cy={2.8} r={1.9} fill="currentColor" />
      <circle cx={5.2} cy={13.2} r={1.9} fill="currentColor" />
      <circle cx={10.9} cy={6.2} r={1.9} fill="currentColor" />
    </svg>
  )
}
