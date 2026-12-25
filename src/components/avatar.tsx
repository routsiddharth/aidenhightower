import { initials } from "@/lib/format";

export function Avatar({ name, src, size = 36, square = true }: { name: string; src?: string | null; size?: number; square?: boolean }) {
  const style = { width: size, height: size };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" style={style} className={`shrink-0 object-cover ${square ? "" : "rounded-full"} border border-rule`} />;
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.36 }}
      className={`flex shrink-0 items-center justify-center border border-ink-soft bg-sheet text-ink tracking-wider ${square ? "" : "rounded-full"}`}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
