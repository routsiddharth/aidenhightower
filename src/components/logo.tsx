/** Placeholder "P" monogram until the real mark is ready. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect x="0.75" y="0.75" width="38.5" height="38.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M13 30V10h8.2c4.3 0 7 2.4 7 6.2s-2.7 6.3-7 6.3H17"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="square"
      />
      <path d="M9.5 21.5h12" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
