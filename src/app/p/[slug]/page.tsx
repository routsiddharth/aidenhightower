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
    <div className="page pt-6">
      <Link href="/photographers" className="eyebrow hover:text-ink">
        ← Back to search
      </Link>

      <section className="mt-5 grid gap-8 md:grid-cols-[180px_1fr_260px]">
        <div className="aspect-[4/5] w-40 overflow-hidden border border-rule md:w-auto">
          {p.portrait_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.portrait_url} alt={p.display_name} className="h-full w-full object-cover" />
          )}
        </div>

        <div>
          <p className="eyebrow">
            {p.city}, N.Y. — {p.years_experience} years in practice
          </p>
          <h1 className="mt-1 text-[2.6rem] leading-[1.05]">{p.display_name}</h1>
          <p className="italic text-ink-soft">{p.specialties.join(" · ")} photographer</p>
          {rating ? (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm hover:underline underline-offset-4">
              <Stars value={Number(rating.average)} /> {Number(rating.average).toFixed(1)} · {rating.count}{" "}
              {rating.count === 1 ? "review" : "reviews"}
            </a>
          ) : (
            <p className="mt-2 text-sm italic text-muted">New to Portfolio — no reviews yet</p>
          )}
          <div className="rule mt-5 pt-4">
            <p className="eyebrow mb-2">About</p>
            <p className="max-w-prose leading-relaxed">{p.bio}</p>
          </div>
        </div>

        <aside className="card h-fit p-4">
          <p className="eyebrow">Book {firstName}</p>
          <p className="mt-1 text-3xl">
            <span className="text-base italic text-muted">from </span>
            {money(p.starting_rate_cents)}
            <span className="text-base">/hr</span>
          </p>
          <dl className="mt-3 text-sm">
            <Row label="Replies" value={p.reply_time} />
            <Row label="Based in" value={`${p.city}, NY`} />
          </dl>
          <Suspense fallback={<div className="mt-4 h-28" />}>
            <BookingActions photographerId={p.id} firstName={firstName} specialties={p.specialties} slug={p.slug} />
          </Suspense>
        </aside>
      </section>

      <section className="mt-12">
        <div className="rule flex items-baseline justify-between pt-3">
          <h2 className="eyebrow !text-ink">Portfolio</h2>
          <p className="text-sm italic text-muted">
            {items.length} {items.length === 1 ? "photograph" : "photographs"}
          </p>
        </div>
        <Gallery items={items} />
      </section>

      <section id="reviews" className="mt-16 scroll-mt-40">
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
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-t border-rule-soft py-2">
      <dt className="eyebrow !text-[0.62rem] self-center">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

async function BookingActions(props: { photographerId: string; firstName: string; specialties: string[]; slug: string }) {
  const viewer = await getViewer();
  if (viewer?.id === props.photographerId) {
    return (
      <div className="mt-4 space-y-2">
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
