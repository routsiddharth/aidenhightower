"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PortfolioItem } from "@/lib/queries";

/** Three-column masonry of the photographer's work; any photograph opens full-screen. */
export function Gallery({ items, name }: { items: PortfolioItem[]; name: string }) {
  const [filter, setFilter] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))] as string[];
  const shown = filter ? items.filter((i) => i.category === filter) : items;

  if (!items.length) return <p className="mt-8 text-lg italic text-muted">No photographs yet.</p>;

  const cols = [0, 1, 2].map((c) => shown.filter((_, k) => k % 3 === c));

  return (
    <>
      {categories.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by photography type">
          {[null, ...categories].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={`border px-4 py-2 text-[17px] ${filter === c ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`}
            >
              {c ?? "All"} <span className="opacity-60">{c ? items.filter((i) => i.category === c).length : items.length}</span>
            </button>
          ))}
        </div>
      )}

      {/* Columns on desktop keep reading order left-to-right; one column on phones */}
      <div className="mt-8 hidden items-start gap-6 md:grid md:grid-cols-3">
        {cols.map((col, c) => (
          <div key={c}>
            {col.map((it) => (
              <Figure key={it.id} it={it} n={items.indexOf(it) + 1} onOpen={() => setOpen(shown.indexOf(it))} />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-6 md:hidden">
        {shown.map((it) => (
          <Figure key={it.id} it={it} n={items.indexOf(it) + 1} onOpen={() => setOpen(shown.indexOf(it))} />
        ))}
      </div>

      {open !== null && <Lightbox items={shown} start={open} name={name} onClose={() => setOpen(null)} />}
    </>
  );
}

function Figure({ it, n, onOpen }: { it: PortfolioItem; n: number; onOpen: () => void }) {
  return (
    <figure className="mb-10">
      <button type="button" onClick={onOpen} aria-label={`Enlarge: ${it.caption}`} className="group block w-full cursor-zoom-in overflow-hidden bg-rule-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={it.image_url} alt={it.caption} loading="lazy" className="w-full transition-transform duration-700 group-hover:scale-[1.03]" />
      </button>
      <figcaption className="mt-3 grid grid-cols-[36px_1fr_auto] items-baseline gap-2.5 text-[17px] leading-snug">
        <span className="eyebrow tabular-nums">{String(n).padStart(2, "0")}</span>
        <i>{it.caption}</i>
        {it.category && <span className="eyebrow">{it.category}</span>}
      </figcaption>
    </figure>
  );
}

function Lightbox({ items, start, name, onClose }: { items: PortfolioItem[]; start: number; name: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const step = useCallback((d: number) => setI((x) => (x + d + items.length) % items.length), [items.length]);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [onClose, step]);

  const it = items[i];
  return (
    <div role="dialog" aria-modal="true" aria-label={`${name} — portfolio`} className="fixed inset-0 z-50 flex flex-col bg-[#0b0b0a] text-white">
      <div className="flex items-center justify-between px-6 py-4">
        <span className="eyebrow !text-white/80">{name} — portfolio</span>
        <button ref={closeBtn} type="button" onClick={onClose} className="eyebrow !text-white">
          Close (Esc)
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={it.image_url} alt={it.caption} className="max-h-full max-w-full object-contain" />
        {items.length > 1 && (
          <>
            <button type="button" aria-label="Previous photograph" onClick={() => step(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 p-4 text-3xl md:left-6">
              ←
            </button>
            <button type="button" aria-label="Next photograph" onClick={() => step(1)} className="absolute right-2 top-1/2 -translate-y-1/2 p-4 text-3xl md:right-6">
              →
            </button>
          </>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-4 px-6 py-4 text-[17px]">
        <i>{it.caption}</i>
        <span className="eyebrow !text-white/70 whitespace-nowrap">
          {String(i + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          {it.category ? ` · ${it.category}` : ""}
        </span>
      </div>
    </div>
  );
}
