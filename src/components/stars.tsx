export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={`tracking-[0.1em] ${className}`} aria-label={`${value} out of 5 stars`}>
      {"★★★★★".slice(0, full)}
      <span className="text-rule">{"★★★★★".slice(full)}</span>
    </span>
  );
}
