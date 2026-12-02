"use client";

import { useState } from "react";
import type { PortfolioItem } from "@/lib/queries";

/** One lead photograph, then a three-column grid with numbered italic captions. */
export function Gallery({ items }: { items: PortfolioItem[] }) {
  const [filter, setFilter] = useState<string | null>(null);
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))] as string[];
  const shown = filter ? items.filter((i) => i.category === filter) : items;
  const [lead, ...rest] = shown;

  if (!items.length) return <p className="mt-6 italic text-muted">No photographs yet.</p>;

  return (
    <>
      {categories.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by photography type">
          <button type="button" className="chip" data-active={filter === null} onClick={() => setFilter(null)}>
            All {items.length}
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className="chip" data-active={filter === c} onClick={() => setFilter(c)}>
              {c} {items.filter((i) => i.category === c).length}
            </button>
          ))}
        </div>
      )}
      {lead && (
        <figure className="mt-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={lead.image_url} alt={lead.caption} className="max-h-[38rem] w-full border border-rule object-cover" />
          <Caption n={items.indexOf(lead) + 1} text={lead.caption} />
        </figure>
      )}
      <div className="mt-6 columns-2 gap-5 md:columns-3">
        {rest.map((item) => (
          <figure key={item.id} className="mb-6 break-inside-avoid">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image_url} alt={item.caption} loading="lazy" className="w-full border border-rule" />
            <Caption n={items.indexOf(item) + 1} text={item.caption} />
          </figure>
        ))}
      </div>
    </>
  );
}

function Caption({ n, text }: { n: number; text: string }) {
  return (
    <figcaption className="mt-1.5 flex justify-between gap-4 text-sm italic text-muted">
      <span>{text}</span>
      <span className="not-italic tabular-nums">{String(n).padStart(2, "0")}</span>
    </figcaption>
  );
}
