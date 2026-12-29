"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CITIES } from "@/lib/constants";
import { RATE_CEIL as CEIL, toQuery, type FilterState } from "./query";

const FLOOR = 50;
const YEARS = [
  [0, "Any"],
  [3, "3+ years"],
  [5, "5+ years"],
  [10, "10+ years"],
] as const;

const pill = "border border-rule bg-paper px-4 py-2.5 text-[17px] transition-colors hover:border-ink";

const option = (on: boolean) =>
  `border px-4.5 py-2.5 text-[17px] ${on ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"}`;

/** City picker + Airbnb-style "Filters" sheet (location, starting rate, experience). State lives in the URL. */
export function Filters(props: FilterState) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const dlg = useRef<HTMLDialogElement>(null);
  const [city, setCity] = useState(props.city);
  const [max, setMax] = useState(props.max || CEIL);
  const [yrs, setYrs] = useState(props.yrs);

  const push = (next: Partial<FilterState>) =>
    start(() => router.replace(`${pathname}${toQuery({ ...props, ...next })}`, { scroll: false }));

  const extra = (props.city ? 1 : 0) + (props.max && props.max < CEIL ? 1 : 0) + (props.yrs ? 1 : 0);

  return (
    <div className={`flex items-center gap-2.5 ${pending ? "opacity-70" : ""}`}>
      <label className="relative">
        <span className="sr-only">Borough</span>
        <select className={`${pill} cursor-pointer appearance-none pr-9`} value={props.city} onChange={(e) => push({ city: e.target.value })}>
          <option value="">All of New York</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-4 top-1/2 -mt-1 h-1.5 w-1.5 rotate-45 border-b-[1.5px] border-r-[1.5px] border-ink" aria-hidden="true" />
      </label>
      <button
        type="button"
        aria-haspopup="dialog"
        className={`${pill} flex items-center gap-2`}
        onClick={() => {
          setCity(props.city);
          setMax(props.max || CEIL);
          setYrs(props.yrs);
          dlg.current?.showModal();
        }}
      >
        Filters
        {extra > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs text-paper">{extra}</span>
        )}
      </button>

      <dialog
        ref={dlg}
        className="sheet"
        aria-labelledby="filtersH"
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current?.close();
        }}
      >
        <div className="grid grid-cols-[40px_1fr_40px] items-center border-b border-rule px-5 py-3.5">
          <button type="button" aria-label="Close filters" className="h-9 w-9" onClick={() => dlg.current?.close()}>
            ✕
          </button>
          <h2 id="filtersH" className="text-center text-[22px]">
            Filters
          </h2>
        </div>
        <div className="px-7">
          <section className="border-b border-rule py-7">
            <h3 className="text-2xl">Location</h3>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Location">
              {["", ...CITIES].map((c) => (
                <button key={c || "all"} type="button" aria-pressed={city === c} onClick={() => setCity(c)} className={option(city === c)}>
                  {c || "Anywhere"}
                </button>
              ))}
            </div>
          </section>
          <section className="border-b border-rule py-7">
            <h3 className="text-2xl">Starting rate</h3>
            <p className="mb-4 mt-1 text-lg text-muted">
              Up to <b className="font-normal">{max >= CEIL ? "any rate" : `$${max}`}</b>
              {max < CEIL ? " an hour" : ""}
            </p>
            <input
              type="range"
              min={FLOOR}
              max={CEIL}
              step={25}
              value={max}
              aria-label="Maximum starting rate"
              onChange={(e) => setMax(Number(e.target.value))}
              className="w-full accent-ink"
            />
          </section>
          <section className="py-7">
            <h3 className="text-2xl">Experience</h3>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Minimum years of experience">
              {YEARS.map(([v, t]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={yrs === v}
                  onClick={() => setYrs(v)}
                  className={option(yrs === v)}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>
        </div>
        <div className="flex items-center justify-between border-t border-rule px-7 py-4">
          <button
            type="button"
            className="text-lg underline underline-offset-4"
            onClick={() => {
              setCity("");
              setMax(CEIL);
              setYrs(0);
            }}
          >
            Clear all
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              dlg.current?.close();
              push({ city, max: max >= CEIL ? 0 : max, yrs });
            }}
          >
            Show photographers
          </button>
        </div>
      </dialog>
    </div>
  );
}
