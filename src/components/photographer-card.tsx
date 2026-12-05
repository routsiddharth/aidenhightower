"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { initials, money } from "@/lib/format";
import type { PhotographerCard as Card } from "@/lib/queries";

const arrow =
  "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-paper/95 text-ink shadow-md transition-opacity hover:scale-105 max-sm:hidden";

/** Search card: a swipeable carousel of the photographer's work, with their details beneath. */
export function PhotographerCard({ p }: { p: Card }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const photos = p.photos.length ? p.photos : p.portrait_url ? [{ url: p.portrait_url, caption: p.display_name }] : [];
  const n = photos.length;
  const href = `/p/${p.slug}`;

  // Track the visible slide as the user swipes or scrolls.
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    const onScroll = () => setI(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
    t.addEventListener("scroll", onScroll, { passive: true });
    return () => t.removeEventListener("scroll", onScroll);
  }, []);

  // Mouse drag to swipe (touch and trackpads already scroll natively).
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  function go(to: number) {
    const t = track.current;
    if (!t) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: Math.max(0, Math.min(n - 1, to)) * t.clientWidth, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <article className="group/card">
      <div className="relative aspect-[4/5] overflow-hidden bg-rule-soft">
        {n ? (
          <div
            ref={track}
            className="snap-track h-full select-none"
            aria-roledescription="carousel"
            aria-label={`${p.display_name}'s work`}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse") return;
              drag.current = { x: e.clientX, left: track.current!.scrollLeft, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              const dx = e.clientX - d.x;
              if (Math.abs(dx) > 4) d.moved = true;
              if (d.moved) {
                track.current!.style.scrollSnapType = "none";
                track.current!.scrollLeft = d.left - dx;
              }
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              drag.current = null;
              if (!d?.moved) return;
              dragged.current = true;
              setTimeout(() => (dragged.current = false), 0);
              track.current!.style.scrollSnapType = "";
              const dx = e.clientX - d.x;
              go(i + (dx < -40 ? 1 : dx > 40 ? -1 : 0));
            }}
            onPointerLeave={() => {
              if (drag.current?.moved) {
                track.current!.style.scrollSnapType = "";
                go(i);
              }
              drag.current = null;
            }}
          >
            {photos.map((ph, k) => (
              <Link
                key={k}
                href={href}
                tabIndex={-1}
                draggable={false}
                onClick={(e) => {
                  if (dragged.current) e.preventDefault();
                }}
                className="block h-full"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ph.url}
                  alt={ph.caption}
                  draggable={false}
                  loading={k ? "lazy" : undefined}
                  className="h-full w-full object-cover"
                />
              </Link>
            ))}
          </div>
        ) : (
          <Link href={href} tabIndex={-1} className="flex h-full items-center justify-center text-5xl tracking-wider text-muted">
            {initials(p.display_name)}
          </Link>
        )}

        {n > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(i - 1)}
              className={`${arrow} left-3 ${i === 0 ? "pointer-events-none !opacity-0" : "opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100"}`}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(i + 1)}
              className={`${arrow} right-3 ${i >= n - 1 ? "pointer-events-none !opacity-0" : "opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100"}`}
            >
              ›
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
              {photos.map((_, k) => (
                <span key={k} className={`h-1.5 w-1.5 rounded-full bg-white transition-opacity ${k === i ? "opacity-100" : "opacity-55"}`} />
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              Photo {i + 1} of {n}
            </p>
          </>
        )}
      </div>

      <Link href={href} className="group/info mt-3.5 grid grid-cols-[40px_1fr] items-start gap-3">
        <Avatar name={p.display_name} src={p.portrait_url} size={40} square={false} />
        <div>
          <h3 className="text-[21px] leading-tight group-hover/info:underline underline-offset-[3px]">{p.display_name}</h3>
          <p className="text-[17px] leading-snug text-muted">
            {p.specialties.join(", ")} · {p.city}
          </p>
          <p className="mt-1.5 text-[17px]">
            <b className="font-semibold">{money(p.starting_rate_cents)}</b> /hr starting
            {p.rating ? <span className="text-muted"> · ★ {p.rating.toFixed(1)}</span> : null}
          </p>
          <p className="text-[17px] text-muted">{p.years_experience} yrs of experience</p>
        </div>
      </Link>
    </article>
  );
}
