import Link from "next/link";
import { Suspense } from "react";
import { SearchBar } from "@/components/search-bar";
import { PhotographerCard } from "@/components/photographer-card";
import { featuredPhotographers } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

export default function HomePage() {
  return (
    <div className="page pb-8 pt-10">
      <SearchBar />

      <section className="mt-12">
        <div className="rule-double flex items-baseline justify-between pt-3">
          <h2 className="eyebrow !text-ink">Featured photographers</h2>
          <Link href="/photographers" className="eyebrow !text-ink hover:underline underline-offset-4">
            See all →
          </Link>
        </div>
        <Suspense fallback={<FeaturedSkeleton />}>
          <Featured />
        </Suspense>
      </section>
    </div>
  );
}

async function Featured() {
  const viewer = await getViewer();
  const city = viewer?.profile.city || "New York";
  const photographers = await featuredPhotographers(city);
  return (
    <>
      <p className="mt-1 italic text-muted">Starting with photographers near you in {city}.</p>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
        {photographers.map((p) => (
          <PhotographerCard key={p.id} p={p} />
        ))}
      </div>
    </>
  );
}

function FeaturedSkeleton() {
  return (
    <>
      <p className="mt-1 italic text-muted">Starting with photographers near you.</p>
      <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="card aspect-[4/6] animate-pulse" />
        ))}
      </div>
    </>
  );
}
