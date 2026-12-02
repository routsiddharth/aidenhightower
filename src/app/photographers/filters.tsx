"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CITIES, SPECIALTIES } from "@/lib/constants";

const FLOOR = 50;
const CEIL = 400;

type Props = { city: string; type: string; min: number; max: number };

export function Filters({ city, type, min, max }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [range, setRange] = useState<[number, number]>([min || FLOOR, max || CEIL]);

  function push(next: Partial<Props>) {
    const v = { city, type, min: range[0], max: range[1], ...next };
    const sp = new URLSearchParams();
    if (v.city) sp.set("city", v.city);
    if (v.type) sp.set("type", v.type);
    if (v.min > FLOOR) sp.set("min", String(v.min));
    if (v.max < CEIL) sp.set("max", String(v.max));
    start(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  }

  const pct = (n: number) => ((n - FLOOR) / (CEIL - FLOOR)) * 100;

  return (
    <div className={`card grid gap-5 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-end ${pending ? "opacity-70" : ""}`}>
      <div>
        <div className="flex items-baseline justify-between">
          <span className="eyebrow">Hourly rate</span>
          <span className="text-sm">
            ${range[0]} – ${range[1]}
            {range[1] >= CEIL ? "+" : ""}
          </span>
        </div>
        <div className="relative mt-3 h-4">
          <div className="absolute top-1/2 h-px w-full -translate-y-1/2 bg-rule" />
          <div
            className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink"
            style={{ left: `${pct(range[0])}%`, right: `${100 - pct(range[1])}%` }}
          />
          {([0, 1] as const).map((i) => (
            <input
              key={i}
              type="range"
              min={FLOOR}
              max={CEIL}
              step={25}
              value={range[i]}
              aria-label={i === 0 ? "Minimum hourly rate" : "Maximum hourly rate"}
              onChange={(e) => {
                const n = Number(e.target.value);
                setRange((r) => (i === 0 ? [Math.min(n, r[1] - 25), r[1]] : [r[0], Math.max(n, r[0] + 25)]));
              }}
              onPointerUp={() => push({})}
              onKeyUp={() => push({})}
              className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
            />
          ))}
        </div>
      </div>
      <label>
        <span className="eyebrow label">Location</span>
        <select className="field !py-1.5" value={city} onChange={(e) => push({ city: e.target.value })}>
          <option value="">Any city</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="eyebrow label">Specialty</span>
        <select className="field !py-1.5" value={type} onChange={(e) => push({ type: e.target.value })}>
          <option value="">Any specialty</option>
          {SPECIALTIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="btn btn-outline !py-2"
        onClick={() => {
          setRange([FLOOR, CEIL]);
          start(() => router.replace(pathname, { scroll: false }));
        }}
      >
        Clear filters
      </button>
    </div>
  );
}
