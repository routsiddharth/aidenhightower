import Link from "next/link";
import { Suspense } from "react";
import { HeroPhotos } from "@/components/hero-photos";
import { heroPhotos, searchPhotographers, type PhotographerCard } from "@/lib/queries";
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

/* ---------- hero: photographers' work behind the search ---------- */
async function Hero() {
  const photos = await heroPhotos();
  return (
    <section id="hero" className="relative h-[100svh] max-h-[1100px] min-h-[640px] overflow-hidden bg-[#151515] text-white" aria-label="Introduction">
      <HeroPhotos photos={photos} />
      <div className="wide relative flex flex-col items-center pt-28 text-center md:pt-36">
        <h1 className="max-w-[20ch] text-balance text-[clamp(2.3rem,4.4vw,4.25rem)] leading-[1.04] tracking-tight [text-shadow:0_1px_18px_rgba(0,0,0,.35)]">
          Working photographers, booked by the hour.
        </h1>
        <SearchForm />
        <Link href="/photographers" className="mt-5 border-b border-white/70 pb-0.5 text-[17px] hover:border-white">
          Browse all photographers
        </Link>
      </div>
    </section>
  );
}

const sel =
  "h-16 w-full cursor-pointer appearance-none bg-transparent pl-6 pr-12 text-[21px] outline-none focus-visible:shadow-[inset_0_-3px_0_var(--color-ink)] md:h-20 md:text-2xl";
const chevron = "pointer-events-none absolute right-6 top-1/2 -mt-1.5 h-2 w-2 rotate-45 border-b-[1.5px] border-r-[1.5px] border-ink";

/** One wide search bar. A plain GET form, so it works before JS loads. */
function SearchForm() {
  return (
    <form
      action="/photographers"
      role="search"
      aria-label="Find a photographer"
      className="mt-10 grid w-full max-w-[900px] bg-paper text-left text-ink sm:grid-cols-[1fr_1fr_auto]"
    >
      <div className="relative border-b border-rule sm:border-b-0 sm:border-r">
        <select name="type" defaultValue="" aria-label="Specialty" className={sel}>
          <option value="">Any specialty</option>
          {SPECIALTIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </div>
      <div className="relative">
        <select name="city" defaultValue="" aria-label="Location" className={sel}>
          <option value="">Anywhere</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </div>
      <button className="m-1.5 h-14 bg-ink px-10 text-xl text-paper transition-colors hover:bg-ink-soft md:h-auto">Search</button>
    </form>
  );
}

/* ---------- rows of photographers ---------- */
const PER_ROW = 4;

async function Rows() {
  const viewer = await getViewer();
  const city = viewer?.profile.city || "New York";
  const all = await searchPhotographers({});
  if (!all.length) return <p className="text-muted">No photographers yet.</p>;

  const near = [...all.filter((p) => p.city === city), ...all.filter((p) => p.city !== city)];
  const favourites = all
    .filter((p) => p.rating)
    .sort((a, b) => b.rating! - a.rating! || b.reviewCount - a.reviewCount);
  const by = (type: Specialty) => all.filter((p) => p.specialties.includes(type));

  return (
    <>
      <Row id="near" title="Featured photographers near you" people={near} />
      <Row id="favourites" title="Our favourites" people={favourites} />
      <Row id="sports" title="Sports" people={by("Sports")} type="Sports" />
      <Row id="events" title="Events" people={by("Event")} type="Event" />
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

/** One photograph filling the card, with the photographer's name and starting price beneath. */
function Tile({ p, type }: { p: PhotographerCard; type?: Specialty }) {
  const photo = p.photos.find((ph) => ph.category === type) ?? p.photos[0];
  const src = photo?.url ?? p.portrait_url;
  return (
    <li className="max-md:!basis-[72%]">
      <Link href={`/p/${p.slug}`} className="group block">
        <div className="aspect-[4/5] overflow-hidden bg-rule-soft">
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={photo?.caption ?? `Portrait of ${p.display_name}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <h3 className="mt-2.5 text-xl leading-snug underline-offset-[3px] group-hover:underline">{p.display_name}</h3>
        <p className="text-[17px] leading-snug text-muted">
          {p.city} · from {money(p.starting_rate_cents)}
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
