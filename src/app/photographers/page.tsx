import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PhotographerCard } from "@/components/photographer-card";
import { searchPhotographers } from "@/lib/queries";
import { SPECIALTIES } from "@/lib/constants";
import { Filters } from "./filters";
import { toQuery, type FilterState } from "./query";

export const metadata: Metadata = { title: "Find a photographer" };

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const num = (v: string | string[] | undefined) => {
  const n = Number(str(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function PhotographersPage({ searchParams }: PageProps<"/photographers">) {
  return (
    <Suspense fallback={<Skeleton />}>
      {searchParams.then((sp) => (
        <Browse f={{ city: str(sp.city), type: str(sp.type), max: num(sp.max), yrs: num(sp.yrs) }} min={num(sp.min)} />
      ))}
    </Suspense>
  );
}

async function Browse({ f, min }: { f: FilterState; min: number }) {
  const results = await searchPhotographers({ city: f.city, type: f.type, min, max: f.max, yrs: f.yrs });
  const title = `${f.type ? `${f.type} photographers` : "Photographers"} in ${f.city || "New York"}`;

  return (
    <>
      <div className="sticky top-[61px] z-30 border-b border-rule bg-paper">
        <div className="wide flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2">
          <nav className="-mb-2 flex gap-7 overflow-x-auto" aria-label="Specialty">
            {["", ...SPECIALTIES].map((s) => {
              const on = f.type === s;
              return (
                <Link
                  key={s || "all"}
                  href={`/photographers${toQuery({ ...f, type: s })}`}
                  scroll={false}
                  aria-current={on ? "page" : undefined}
                  className={`whitespace-nowrap border-b-2 pb-3 pt-2 text-lg transition-colors ${
                    on ? "border-ink text-ink" : "border-transparent text-muted hover:border-rule hover:text-ink"
                  }`}
                >
                  {s || "All"}
                </Link>
              );
            })}
          </nav>
          <Filters key={toQuery(f)} {...f} />
        </div>
      </div>

      <div className="wide pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[clamp(2rem,3vw,2.75rem)] leading-tight tracking-tight">{title}</h1>
          <p className="text-lg text-muted">{results.length} available</p>
        </div>

        {results.length ? (
          <div className="mt-8 grid gap-x-6 gap-y-12 [grid-template-columns:repeat(auto-fill,minmax(270px,1fr))]">
            {results.map((p) => (
              <PhotographerCard key={p.id} p={p} />
            ))}
          </div>
        ) : (
          <div className="mt-10 border-y border-ink py-16 text-center">
            <p className="text-3xl">No one matches those filters yet.</p>
            <p className="mt-2 text-lg text-muted">Try another borough or a wider rate.</p>
            <Link href="/photographers" className="btn btn-primary mt-6">
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

function Skeleton() {
  return (
    <div className="wide pt-24">
      <div className="grid gap-6 [grid-template-columns:repeat(auto-fill,minmax(270px,1fr))]">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse bg-rule-soft" />
        ))}
      </div>
    </div>
  );
}
