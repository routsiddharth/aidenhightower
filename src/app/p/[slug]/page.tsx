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

      {/* LinkedIn-style header: tall headshot on the left, details and bio on the right */}
      <section className="mt-7 grid items-start gap-6 md:grid-cols-[minmax(240px,340px)_minmax(0,1fr)] md:gap-16">
        <div className="aspect-[3/4] w-full max-w-[260px] overflow-hidden bg-rule-soft md:max-w-none">
          {p.portrait_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.portrait_url} alt={`Portrait of ${p.display_name}`} className="h-full w-full object-cover" />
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

          <div className="mt-8 max-w-sm">
            <p className="mb-4 text-[17px] text-muted">
              <span className="text-[28px] text-rust">{money(p.starting_rate_cents)}</span> /hr starting · custom quote
            </p>
            <Suspense fallback={<div className="h-28" />}>
              <BookingActions photographerId={p.id} firstName={firstName} specialties={p.specialties} slug={p.slug} />
            </Suspense>
          </div>
        </div>
      </section>
    </div>

    {/* Horizontal rule, then the work */}
    <section className="mt-16 border-t border-ink pt-10" aria-labelledby="workH">
      <div className="wide flex items-baseline justify-between gap-4">
        <h2 id="workH" className="eyebrow !text-ink">
          Work · {items.length} {items.length === 1 ? "photograph" : "photographs"}
        </h2>
        <p className="eyebrow hidden sm:block">Select a photograph to enlarge</p>
      </div>
      <div className="wide">
        <Gallery items={items} name={p.display_name} />
      </div>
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
