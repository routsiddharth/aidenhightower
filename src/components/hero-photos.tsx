"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type HeroPhoto = { url: string; caption: string; name: string; slug: string };

const HOLD_MS = 6000;

/**
 * Home page background: photographers' work, fading from one to the next with a slow drift.
 * The first photograph is in the server HTML; each following one loads while the current shows.
 * With reduced motion it stays on the first photograph.
 */
export function HeroPhotos({ photos }: { photos: HeroPhoto[] }) {
  const [{ now, prev }, setSlide] = useState({ now: 0, prev: -1 });
  const [seen, setSeen] = useState(0);
  const ready = useRef(new Set([0]));
  const n = photos.length;

  useEffect(() => {
    if (n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Start fetching the next photograph now, and only move on once it has arrived.
    const preload = setTimeout(() => setSeen((s) => Math.max(s, Math.min(now + 1, n - 1))), 1000);
    const next = (now + 1) % n;
    const tick = setInterval(() => {
      if (!document.hidden && ready.current.has(next)) setSlide({ now: next, prev: now });
    }, HOLD_MS);
    return () => {
      clearTimeout(preload);
      clearInterval(tick);
    };
  }, [now, n]);

  if (!n) return null;
  const current = photos[now];

  return (
    <>
      <div className="absolute inset-0">
        {photos.slice(0, seen + 1).map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.url}
            src={p.url}
            alt={i === now ? `${p.caption} Photograph by ${p.name}.` : ""}
            aria-hidden={i !== now}
            fetchPriority={i ? "low" : "high"}
            onLoad={() => ready.current.add(i)}
            className={`hero-photo absolute inset-0 h-full w-full object-cover ${i === now ? "opacity-100" : "opacity-0"} ${
              i === now || i === prev ? "hero-drift" : ""
            }`}
          />
        ))}
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,.38) 30%,rgba(0,0,0,.38) 65%,rgba(0,0,0,.6) 100%)" }}
      />
      <div className="pointer-events-none absolute inset-0 hidden bg-black/35 dark:block" />
      <div className="wide absolute inset-x-0 bottom-0 z-10 pb-7">
        <p className="text-[17px]">
          Photo by{" "}
          <Link href={`/p/${current.slug}`} className="border-b border-white/70 hover:border-white">
            {current.name}
          </Link>
        </p>
      </div>
    </>
  );
}
