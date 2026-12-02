import type { Metadata } from "next";
import { Suspense } from "react";
import { PhotographerCard } from "@/components/photographer-card";
import { searchPhotographers } from "@/lib/queries";
import { Filters } from "./filters";

export const metadata: Metadata = { title: "Find a photographer" };

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const num = (v: string | string[] | undefined) => {
  const n = Number(str(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export default function PhotographersPage({ searchParams }: PageProps<"/photographers">) {
  return (
    <div className="page pt-10">
      <h1 className="text-4xl">Find a photographer</h1>
      <Suspense fallback={<div className="card mt-5 h-24 animate-pulse" />}>
        {searchParams.then((sp) => (
          <Results city={str(sp.city)} type={str(sp.type)} min={num(sp.min)} max={num(sp.max)} />
        ))}
      </Suspense>
    </div>
  );
}

async function Results({ city, type, min, max }: { city: string; type: string; min: number; max: number }) {
  const results = await searchPhotographers({ city, type, min, max });
  return (
    <>
      <div className="mt-5">
        <Filters key={`${city}|${type}|${min}|${max}`} city={city} type={type} min={min} max={max} />
      </div>
      <p className="mt-6 italic text-muted">
        {results.length} {results.length === 1 ? "photographer" : "photographers"}
        {type ? ` for ${type.toLowerCase()}` : ""}
        {city ? ` in ${city}` : ""}.
      </p>
      {results.length ? (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
          {results.map((p) => (
            <PhotographerCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="card mt-4 p-10 text-center">
          <p className="text-xl">No one matches those filters yet.</p>
          <p className="mt-1 italic text-muted">Try widening the rate range or choosing any city.</p>
        </div>
      )}
    </>
  );
}
