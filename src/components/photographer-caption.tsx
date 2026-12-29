import { money } from "@/lib/format";
import type { PhotographerCard } from "@/lib/queries";

/** Listing caption. Each line pairs a left and right fact on one baseline: name and price in bold, the rest regular. */
export function PhotographerCaption({ p }: { p: PhotographerCard }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-baseline gap-x-5 pt-4 text-[19px] leading-[1.45]">
      <h3 className="font-bold underline-offset-4 group-hover:underline">{p.display_name}</h3>
      <p className="text-right font-bold lining-nums">From {money(p.starting_rate_cents)}/hr</p>
      <p>{p.city}</p>
      <p className="text-right">{p.specialties.join(", ")}</p>
    </div>
  );
}
