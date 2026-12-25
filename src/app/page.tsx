import Link from "next/link";
import { Suspense } from "react";
import { photoOfTheMonth, searchPhotographers, type PhotographerCard } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { CITIES, SPECIALTIES, type Specialty } from "@/lib/constants";
import { money } from "@/lib/format";

export default function HomePage() {
  return (
    <>
      <Hero />
      <div className="wide space-y-16 pt-16">
        <Suspense fallback={<RowSkeleton />}>
          <Rows />
        </Suspense>
      </div>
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
            <p className="eyebrow !text-white/85 sm:whitespace-nowrap">Photograph of the month · {photo.month}</p>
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

/* ---------- rows of photographers ---------- */
const PER_ROW = 4;

async function Rows() {
  const viewer = await getViewer();
  const city = viewer?.profile.city || "New York";
  const all = await searchPhotographers({});
  if (!all.length) return <p className="italic text-muted">No photographers yet.</p>;

  const near = [...all.filter((p) => p.city === city), ...all.filter((p) => p.city !== city)];
  const favourites = all
    .filter((p) => p.rating)
    .sort((a, b) => b.rating! - a.rating! || b.reviewCount - a.reviewCount);
  const by = (type: Specialty) => all.filter((p) => p.specialties.includes(type));

  return (
    <>
      <Row id="near" title="Featured photographers near you" people={near} />
      <Row id="favourites" title="Our favourites" people={favourites} />
      <Row id="sports" title="Featured in sports" people={by("Sports")} type="Sports" />
      <Row id="events" title="Featured in events" people={by("Event")} type="Event" />
    </>
  );
}

function Row({ id, title, people, type }: { id: string; title: string; people: PhotographerCard[]; type?: Specialty }) {
  if (!people.length) return null;
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-[clamp(1.6rem,2.4vw,2.25rem)] leading-tight tracking-tight">
          {title}
        </h2>
        <Link href={type ? `/photographers?type=${type}` : "/photographers"} className="btn btn-primary" aria-label={`See all: ${title}`}>
          See all
        </Link>
      </div>
      <ul className="snap-track mt-5 gap-2 md:!grid md:grid-cols-4">
        {people.slice(0, PER_ROW).map((p) => (
          <Tile key={p.id} p={p} type={type} />
        ))}
      </ul>
    </section>
  );
}

/** One photograph shown whole, like a print on a wall, with the photographer's details around it. */
function Tile({ p, type }: { p: PhotographerCard; type?: Specialty }) {
  const photo = p.photos.find((ph) => ph.category === type) ?? p.photos[0];
  const src = photo?.url ?? p.portrait_url;
  return (
    <li className="max-md:!basis-[72%]">
      <Link href={`/p/${p.slug}`} className="group block">
        <div className="flex aspect-[4/5] flex-col bg-rule-soft p-4 transition-colors group-hover:bg-rule">
          <h3 className="eyebrow !text-ink">{p.display_name}</h3>
          <div className="flex min-h-0 flex-1 items-center justify-center p-3">
            {src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt={photo?.caption ?? `Portrait of ${p.display_name}`}
                loading="lazy"
                className="max-h-full max-w-full object-contain shadow-[0_10px_24px_-10px_rgba(0,0,0,.45)]"
              />
            )}
          </div>
        </div>
        <p className="mt-2.5 text-lg leading-snug">{p.specialties.join(", ")}</p>
        <p className="text-[17px] leading-snug text-muted">
          {p.city} · {money(p.starting_rate_cents)} /hr starting
        </p>
      </Link>
    </li>
  );
}

function RowSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 pt-14 md:grid-cols-4">
      {Array.from({ length: PER_ROW }, (_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse bg-rule-soft" />
      ))}
    </div>
  );
}
