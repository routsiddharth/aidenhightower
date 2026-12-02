import Link from "next/link";
import { initials, money } from "@/lib/format";
import type { PhotographerCard as Card } from "@/lib/queries";

export function PhotographerCard({ p }: { p: Card }) {
  return (
    <Link href={`/p/${p.slug}`} className="group card flex flex-col transition-colors hover:border-ink">
      <div className="aspect-[4/5] overflow-hidden border-b border-rule bg-rule-soft">
        {p.portrait_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.portrait_url}
            alt={p.display_name}
            loading="lazy"
            className="h-full w-full object-cover grayscale-[15%] transition duration-500 group-hover:scale-[1.02] group-hover:grayscale-0"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-5xl tracking-wider text-muted" aria-hidden="true">
            {initials(p.display_name)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-4 pb-3 pt-3.5">
        <p className="eyebrow !text-[0.62rem]">{p.city}, N.Y.</p>
        <h3 className="mt-1 text-xl leading-tight">{p.display_name}</h3>
        <p className="text-sm italic text-muted">{p.specialties.join(" · ")}</p>
        <div className="rule mt-auto flex items-baseline justify-between pt-2.5 text-sm" style={{ marginTop: "0.9rem" }}>
          <span className="whitespace-nowrap">
            <span className="italic text-muted">from</span> {money(p.starting_rate_cents)}/hr
          </span>
          <span className="whitespace-nowrap text-muted">
            {p.rating ? <span className="hidden sm:inline">★ {p.rating.toFixed(1)} · </span> : null}
            {p.years_experience} yrs
          </span>
        </div>
      </div>
    </Link>
  );
}
