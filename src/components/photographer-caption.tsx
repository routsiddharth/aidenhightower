import Link from "next/link";
import { money } from "@/lib/format";
import type { PhotographerCard } from "@/lib/queries";

/**
 * Listing caption: name and price in bold, then city and specialty tags. Each row sets its own widths,
 * so long specialties never squeeze the name, which stays on one line. Type eases down on narrow cards.
 * The name's link stretches over the whole caption; the tags sit above it and open their category.
 */
export function PhotographerCaption({ p }: { p: PhotographerCard }) {
  return (
    <div className="@container relative pt-4">
      <div className="text-[clamp(16px,5.6cqi,19px)] leading-[1.45]">
        <div className="flex items-baseline justify-between gap-x-4">
          <h3 className="min-w-0 truncate font-bold" title={p.display_name}>
            <Link href={`/p/${p.slug}`} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
              {p.display_name}
            </Link>
          </h3>
          <p className="shrink-0 whitespace-nowrap font-bold lining-nums">From {money(p.starting_rate_cents)}/hr</p>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-x-4">
          <p className="shrink-0 whitespace-nowrap">{p.city}</p>
          <ul className="flex flex-wrap justify-end gap-1.5" aria-label="Specialties">
            {p.specialties.map((s) => (
              <li key={s}>
                <Link
                  href={`/photographers?type=${encodeURIComponent(s)}`}
                  aria-label={`See all ${s} photographers`}
                  className="relative z-10 block whitespace-nowrap border border-rule bg-paper px-2 py-0.5 text-[0.84em] transition-colors hover:border-ink hover:bg-ink hover:text-paper"
                >
                  {s}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
