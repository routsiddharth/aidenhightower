import Link from "next/link";
import { Suspense } from "react";
import { featuredPhotographers, photoOfTheMonth, type PhotographerCard } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { CITIES, SPECIALTIES } from "@/lib/constants";
import { money } from "@/lib/format";

export default function HomePage() {
  return (
    <>
      <Hero />

      <section className="wide pb-24 pt-24" aria-labelledby="featured">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="featured" className="eyebrow !text-ink">
            Featured photographers
          </h2>
          <Link href="/photographers" className="eyebrow !text-ink border-b border-ink pb-0.5 hover:!text-rust hover:border-rust">
            See all →
          </Link>
        </div>
        <Suspense fallback={<FeaturedSkeleton />}>
          <Featured />
        </Suspense>
      </section>

      <HowItWorks />
    </>
  );
}

/* ---------- hero: one photograph, changed monthly ---------- */
async function Hero() {
  const photo = await photoOfTheMonth();
  return (
    <section id="hero" className="relative h-[100svh] max-h-[1100px] min-h-[640px] overflow-hidden bg-[#151413] text-white" aria-label="Introduction">
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.url}
          alt={`${photo.caption} Photograph by ${photo.name}.`}
          fetchPriority="high"
          className="hero-still absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(180deg,rgba(0,0,0,.62) 0%,rgba(0,0,0,.25) 30%,rgba(0,0,0,.18) 52%,rgba(0,0,0,.72) 100%)" }}
      />
      <div className="wide absolute inset-0 flex flex-col items-center pt-28 text-center md:pt-36">
        <h1 className="max-w-[20ch] text-balance text-[clamp(2.3rem,4.4vw,4.25rem)] leading-[1.04] tracking-tight [text-shadow:0_1px_18px_rgba(0,0,0,.35)]">
          Working photographers, <em>booked by the hour.</em>
        </h1>
        <SearchForm />
        <Link href="/photographers" className="eyebrow !text-white mt-5 hidden border-b border-white/70 pb-0.5 hover:border-white sm:inline-block">
          Browse all photographers
        </Link>
        {photo && (
          <div className="mt-auto flex w-full flex-col items-start gap-2 pb-7 text-left sm:flex-row sm:items-end sm:justify-between">
            <p className="text-[17px] [text-shadow:0_1px_12px_rgba(0,0,0,.5)]">
              <i>{photo.caption}</i> —{" "}
              <Link href={`/p/${photo.slug}`} className="border-b border-white/70 hover:border-white">
                {photo.name}
              </Link>
            </p>
            <p className="eyebrow !text-white/85 whitespace-nowrap">Photograph of the month · {photo.month}</p>
          </div>
        )}
      </div>
    </section>
  );
}

const fld = "relative bg-paper px-5 pb-3 pt-3.5 text-left text-ink shadow-[0_14px_40px_rgba(0,0,0,.22)] focus-within:shadow-[inset_0_-3px_0_var(--color-rust)]";
const sel = "w-full cursor-pointer appearance-none bg-transparent pr-6 text-[22px] outline-none";
const chevron = "pointer-events-none absolute bottom-6 right-5 h-2 w-2 rotate-45 border-b-[1.5px] border-r-[1.5px] border-ink";

/** Plain GET form, so it works before JS loads. */
function SearchForm() {
  return (
    <form action="/photographers" role="search" aria-label="Find a photographer" className="mt-10 grid w-full max-w-[780px] gap-2.5 sm:grid-cols-[1fr_1fr_auto]">
      <label className={fld}>
        <span className="eyebrow block">What</span>
        <select name="type" defaultValue="" className={sel}>
          <option value="">Any specialty</option>
          {SPECIALTIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </label>
      <label className={fld}>
        <span className="eyebrow block">Where</span>
        <select name="city" defaultValue="" className={sel}>
          <option value="">Anywhere</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </label>
      <button className="eyebrow !text-paper flex items-center justify-between gap-3.5 bg-ink px-7 py-4 shadow-[0_14px_40px_rgba(0,0,0,.22)] transition-colors hover:bg-rust">
        Search <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}

/* ---------- featured photographers ---------- */
async function Featured() {
  const viewer = await getViewer();
  const city = viewer?.profile.city || "New York";
  const photographers = await featuredPhotographers(city);
  if (!photographers.length) return <p className="mt-8 italic text-muted">No photographers yet.</p>;
  return (
    <ul className="mt-8 border-y border-ink">
      {photographers.map((p) => (
        <FeaturedRow key={p.id} p={p} />
      ))}
    </ul>
  );
}

function FeaturedRow({ p }: { p: PhotographerCard }) {
  const thumb = p.photos[0]?.url ?? p.portrait_url;
  return (
    <li className="border-b border-rule last:border-b-0">
      <Link
        href={`/p/${p.slug}`}
        className="group relative grid grid-cols-[64px_1fr_auto] items-center gap-x-4 gap-y-1 py-3.5 transition-colors hover:bg-ink hover:text-paper md:grid-cols-[1fr_auto_auto] md:gap-x-10 md:py-4 md:pr-0"
      >
        {thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            loading="lazy"
            className="row-span-2 h-20 w-16 object-cover md:pointer-events-none md:absolute md:right-[34rem] md:top-1/2 md:z-10 md:h-64 md:w-52 md:-translate-y-1/2 md:rotate-2 md:opacity-0 md:shadow-2xl md:transition md:duration-300 md:group-hover:rotate-0 md:group-hover:opacity-100"
          />
        )}
        <span className="col-span-2 text-[clamp(2.2rem,4.4vw,4.25rem)] leading-none tracking-tight md:col-span-1 md:pl-2">{p.display_name}</span>
        <span className="text-base md:w-72">
          <i className="block">{p.specialties.join(", ")}</i>
          <span className="eyebrow !text-current opacity-70">
            {p.city} · {p.years_experience} years
          </span>
        </span>
        <span className="justify-self-end whitespace-nowrap text-right md:w-44 md:pr-2">
          <span className="eyebrow !text-current opacity-70">From </span>
          <b className="text-2xl font-normal text-rust group-hover:text-paper">{money(p.starting_rate_cents)}</b>
          <span className="eyebrow !text-current opacity-70">/hr</span>
        </span>
      </Link>
    </li>
  );
}

function FeaturedSkeleton() {
  return (
    <ul className="mt-8 border-y border-ink">
      {Array.from({ length: 4 }, (_, i) => (
        <li key={i} className="h-24 animate-pulse border-b border-rule bg-rule-soft/40" />
      ))}
    </ul>
  );
}

/* ---------- how it works ---------- */
const STEPS = [
  ["Browse portfolios", "Look at full bodies of work. Filter by borough, specialty and starting rate."],
  ["Message about your date", "Tell the photographer what you’re planning — the date, the place, the people."],
  ["Get a custom quote", "They send a quote written for your shoot. The “from” rate is only where it starts."],
  ["Pay the quote to book", "Pay the quote to lock the date. The photographer is paid after the shoot."],
];

/** Reads like a printed booking guide: a short intro on the left, ruled steps on the right. */
function HowItWorks() {
  return (
    <section id="how" className="wide scroll-mt-16 border-t border-ink pb-28 pt-20" aria-labelledby="howH">
      <div className="grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-20">
        <div className="md:sticky md:top-28 md:self-start">
          <h2 id="howH" className="text-[clamp(2.1rem,3.2vw,3rem)] leading-[1.05] tracking-tight">
            How booking works
          </h2>
          <p className="mt-4 max-w-[34ch] text-lg text-muted">
            No packages to pick from. You tell a photographer about your shoot and they price it for you.
          </p>
          <Link href="/photographers" className="eyebrow !text-ink mt-8 inline-block border-b border-ink pb-0.5 hover:!text-rust hover:border-rust">
            Start browsing →
          </Link>
        </div>
        <ol className="border-t border-ink">
          {STEPS.map(([t, d]) => (
            <li key={t} className="grid gap-2 border-b border-rule py-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:gap-10">
              <h3 className="text-[clamp(1.6rem,2.2vw,2rem)] leading-tight">{t}</h3>
              <p className="text-lg leading-relaxed text-muted sm:pt-1.5">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
