"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toggleBlockedDate } from "@/app/actions/photographer";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function AvailabilityCalendar({ today, blocked, booked }: { today: string; blocked: string[]; booked: Record<string, string> }) {
  const [y0, m0] = today.split("-").map(Number);
  const [cursor, setCursor] = useState({ y: y0, m: m0 - 1 });
  const [optimistic, toggle] = useOptimistic(new Set(blocked), (set: Set<string>, day: string) => {
    const next = new Set(set);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    return next;
  });
  const [, start] = useTransition();

  const first = new Date(cursor.y, cursor.m, 1).getDay();
  const days = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const label = new Date(cursor.y, cursor.m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const move = (delta: number) => setCursor(({ y, m }) => ({ y: m + delta < 0 ? y - 1 : m + delta > 11 ? y + 1 : y, m: (m + delta + 12) % 12 }));

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => move(-1)} className="btn btn-outline !px-3 !py-1.5" aria-label="Previous month">
          ←
        </button>
        <h2 className="text-2xl">{label}</h2>
        <button type="button" onClick={() => move(1)} className="btn btn-outline !px-3 !py-1.5" aria-label="Next month">
          →
        </button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-px border border-rule bg-rule text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="eyebrow bg-paper py-1.5 !text-[0.6rem]">
            {w}
          </div>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <div key={`pad${i}`} className="bg-paper/60" />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = iso(cursor.y, cursor.m, i + 1);
          const past = d < today;
          const isBooked = booked[d];
          const isBlocked = optimistic.has(d);
          return (
            <button
              key={d}
              type="button"
              disabled={past || Boolean(isBooked)}
              onClick={() =>
                start(async () => {
                  toggle(d);
                  await toggleBlockedDate(d);
                })
              }
              title={isBooked ? `Booked: ${isBooked}` : isBlocked ? "Blocked — click to open" : "Open — click to block"}
              className={`flex min-h-16 flex-col items-start p-1.5 text-left text-sm transition-colors ${
                isBooked ? "bg-ink text-paper" : isBlocked ? "bg-rust-soft text-rust" : "bg-sheet hover:bg-paper"
              } ${past ? "opacity-40" : ""} ${d === today ? "outline outline-1 -outline-offset-2 outline-ink" : ""}`}
            >
              <span className={`tabular-nums ${isBlocked && !isBooked ? "line-through" : ""}`}>{i + 1}</span>
              {isBooked && <span className="mt-auto truncate text-[0.65rem]">{isBooked}</span>}
              {isBlocked && !isBooked && <span className="mt-auto text-[0.65rem]">Unavailable</span>}
            </button>
          );
        })}
        {Array.from({ length: (7 - ((first + days) % 7)) % 7 }, (_, i) => (
          <div key={`end${i}`} className="bg-paper/60" />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">
        <Legend className="bg-sheet border border-rule" label="Open" />
        <Legend className="bg-rust-soft" label="Blocked by you" />
        <Legend className="bg-ink" label="Booked" />
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-3 w-3 ${className}`} /> {label}
    </span>
  );
}
