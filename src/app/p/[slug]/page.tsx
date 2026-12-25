import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPhotographerPage } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { money, shortDate } from "@/lib/format";
import { requestToday } from "@/lib/today";
import { Stars } from "@/components/stars";
import { Gallery } from "./gallery";
import { BookingBox } from "./booking-box";

export async function generateMetadata({ params }: PageProps<"/p/[slug]">): Promise<Metadata> {
  const data = await getPhotographerPage((await params).slug);
  if (!data) return { title: "Photographer not found" };
  const { photographer: p } = data;
  return { title: p.display_name, description: `${p.specialties.join(", ")} photographer in ${p.city}. ${p.bio.slice(0, 140)}` };
}

export default function PhotographerRoute({ params }: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<div className="page min-h-[60vh] pt-10" />}>
      {params.then(({ slug }) => (
        <PhotographerPage slug={slug} />
      ))}
    </Suspense>
  );
}

async function PhotographerPage({ slug }: { slug: string }) {
  const data = await getPhotographerPage(slug);
  if (!data) notFound();
  const { photographer: p, items, reviews, rating } = data;
  const firstName = p.display_name.split(" ")[0];

  return (
    <>
    <div className="wide pt-8">
      <Link href="/photographers" className="eyebrow !text-ink border-b border-ink pb-0.5 hover:!text-rust hover:border-rust">
        ← All photographers
      </Link>

      {/* Headshot, details, then a booking box. The headshot stretches so its bottom edge lines up with the box. */}
      <section className="mt-7 grid gap-6 md:grid-cols-[minmax(220px,300px)_minmax(0,1fr)] md:gap-x-12 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)_minmax(280px,320px)]">
        <div className="relative aspect-[3/4] w-full max-w-[260px] overflow-hidden bg-rule-soft md:row-span-2 md:aspect-auto md:min-h-[400px] md:max-w-none lg:row-span-1">
          {p.portrait_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.portrait_url} alt={`Portrait of ${p.display_name}`} className="absolute inset-0 h-full w-full object-cover" />
          )}
        </div>

        <div>
          <h1 className="text-[clamp(2.75rem,4vw,4rem)] leading-none tracking-tight">{p.display_name}</h1>
          <p className="mt-2 text-[19px] text-muted">
            <i className="text-ink">{p.specialties.join(", ")}</i> · {p.city}
          </p>
          {rating ? (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 hover:underline underline-offset-4">
              <Stars value={Number(rating.average)} /> {Number(rating.average).toFixed(1)} · {rating.count}{" "}
              {rating.count === 1 ? "review" : "reviews"}
            </a>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y border-rule py-5 sm:grid-cols-3">
            <Fact label="Experience" value={`${p.years_experience} years`} />
            <Fact label="Replies" value={p.reply_time} />
            <Fact label="Based in" value={p.city} />
          </dl>

          <p className="mt-6 max-w-[56ch] text-[21px] leading-[1.55]">{p.bio}</p>

        </div>

        <aside className="card self-end p-6" aria-label={`Book ${firstName}`}>
          <p className="mb-4 text-[19px] text-muted">{money(p.starting_rate_cents)} /hr starting · custom quote</p>
          <Suspense fallback={<div className="h-[7.75rem]" />}>
            <BookingActions photographerId={p.id} firstName={firstName} specialties={p.specialties} slug={p.slug} />
          </Suspense>
        </aside>
      </section>
    </div>

    {/* Horizontal rule, then the work */}
    <section className="wide mt-12" aria-labelledby="workH">
      <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-8">
        <h2 id="workH" className="eyebrow !text-ink">
          Work · {items.length} {items.length === 1 ? "photograph" : "photographs"}
        </h2>
        <p className="eyebrow hidden sm:block">Select a photograph to enlarge</p>
      </div>
      <Gallery items={items} name={p.display_name} />
    </section>

    <div className="wide">
      <section id="reviews" className="mt-20 scroll-mt-24">
        <div className="rule-double flex items-baseline justify-between pt-3">
          <h2 className="eyebrow !text-ink">Reviews</h2>
          {rating && (
            <p className="text-sm">
              <Stars value={Number(rating.average)} /> {Number(rating.average).toFixed(1)} from {rating.count}
            </p>
          )}
        </div>
        {reviews.length ? (
          <ul className="mt-2">
            {reviews.map((r) => (
              <li key={r.id} className="grid gap-1 border-b border-rule-soft py-5 sm:grid-cols-[200px_1fr]">
                <div>
                  <Stars value={r.rating} className="text-sm" />
                  <p className="mt-1">{r.reviewer}</p>
                  <p className="text-sm italic text-muted">
                    {r.event_type} · {shortDate(r.created_at.slice(0, 10))}
                  </p>
                </div>
                <p className="leading-relaxed">&ldquo;{r.body}&rdquo;</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 italic text-muted">Reviews appear here after {firstName}&rsquo;s first completed booking.</p>
        )}
      </section>
    </div>
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 text-[26px] leading-tight">{value}</dd>
    </div>
  );
}

async function BookingActions(props: { photographerId: string; firstName: string; specialties: string[]; slug: string }) {
  const viewer = await getViewer();
  if (viewer?.id === props.photographerId) {
    return (
      <div className="space-y-2">
        <Link href="/profile/portfolio" className="btn btn-primary w-full">
          Edit portfolio
        </Link>
        <Link href="/profile/photographer" className="btn btn-outline w-full">
          Edit details
        </Link>
        <p className="text-center text-sm italic text-muted">This is how clients see your page.</p>
      </div>
    );
  }
  return <BookingBox {...props} signedIn={Boolean(viewer)} today={await requestToday()} />;
}
