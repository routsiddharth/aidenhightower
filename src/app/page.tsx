import Link from "next/link";
import { Suspense } from "react";
import { HeroPhotos } from "@/components/hero-photos";
import { PhotographerCaption } from "@/components/photographer-caption";
import { heroPhotos, searchPhotographers, type PhotographerCard } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";
import { CITIES, SPECIALTIES, type Specialty } from "@/lib/constants";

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
      <div className="wide relative flex h-full flex-col items-center justify-center text-center">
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
  "h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pl-5 pr-9 text-[17px] max-[360px]:pl-3 max-[360px]:pr-5 max-[360px]:text-base outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/20 sm:pl-6 sm:text-lg [&>option]:bg-paper [&>option]:text-ink";
const chevron = "pointer-events-none absolute right-4 top-1/2 -mt-1 max-[360px]:right-2.5 h-1.5 w-1.5 rotate-45 border-b-[1.5px] border-r-[1.5px] border-white sm:right-5";

/** A slim, tinted-glass search bar, so the photograph carries on behind it. It dims bright
 * photographs so the white words stay readable. A plain GET form, so it works before JS loads. */
function SearchForm() {
  return (
    <form
      action="/photographers"
      role="search"
      aria-label="Find a photographer"
      className="mt-8 grid h-13 w-full max-w-[560px] grid-cols-[1fr_1fr_auto] rounded-full border border-white/40 bg-white/15 p-1 text-left text-white backdrop-blur-md backdrop-brightness-[.62] dark:border-white/25 dark:bg-black/30 [text-shadow:0_1px_8px_rgba(0,0,0,.45)]"
    >
      <div className="relative min-w-0">
        <select name="type" defaultValue="" aria-label="Specialty" className={sel}>
          <option value="">Any specialty</option>
          {SPECIALTIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </div>
      <div className="relative min-w-0 before:absolute before:inset-y-2.5 before:left-0 before:w-px before:bg-white/40">
        <select name="city" defaultValue="" aria-label="Location" className={sel}>
          <option value="">Anywhere</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className={chevron} aria-hidden="true" />
      </div>
      <button
        aria-label="Search"
        className="flex items-center justify-center rounded-full bg-paper text-lg text-ink transition-colors [text-shadow:none] hover:bg-ink hover:text-paper dark:bg-white/20 dark:text-white dark:hover:bg-ink dark:hover:text-paper max-sm:aspect-square sm:px-6"
      >
        <span className="max-sm:hidden">Search</span>
        <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m13 13 4.5 4.5" />
        </svg>
      </button>
    </form>
  );
}

/* ---------- rows of photographers ---------- */
const PER_ROW = 3;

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
        <Link href={type ? `/photographers?type=${type}` : "/photographers"} className="see-all" aria-label={`See all: ${title}`}>
          <svg aria-hidden="true">
            <rect width="100%" height="100%" pathLength={1} />
          </svg>
          See all
        </Link>
      </div>
      <ul className="snap-track mt-6 gap-5 lg:!grid lg:grid-cols-3 lg:gap-10">
        {people.slice(0, PER_ROW).map((p) => (
          <Tile key={p.id} p={p} type={type} />
        ))}
      </ul>
    </section>
  );
}

/** One landscape photograph with the listing caption beneath. */
function Tile({ p, type }: { p: PhotographerCard; type?: Specialty }) {
  const photo = p.photos.find((ph) => ph.category === type) ?? p.photos[0];
  const src = photo?.url ?? p.portrait_url;
  return (
    <li className="max-sm:!basis-[86%] sm:max-lg:!basis-[46%]">
      <Link href={`/p/${p.slug}`} tabIndex={-1} className="block">
        <div className="aspect-[3/2] overflow-hidden bg-rule-soft">
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={photo?.caption ?? `Portrait of ${p.display_name}`}
              loading="lazy"
              className="h-full w-full object-cover object-[50%_20%]"
            />
          )}
        </div>
      </Link>
      <PhotographerCaption p={p} />
    </li>
  );
}

function RowSkeleton() {
  return (
    <div className="grid gap-5 pt-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-10">
      {Array.from({ length: PER_ROW }, (_, i) => (
        <div key={i} className="aspect-[3/2] animate-pulse bg-rule-soft" />
      ))}
    </div>
  );
}
