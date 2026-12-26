import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { createAdminClient } from "./supabase/admin";
import type { Database } from "./supabase/database.types";

type Photographer = Database["public"]["Tables"]["photographer_profiles"]["Row"];
export type PortfolioItem = Database["public"]["Tables"]["portfolio_items"]["Row"];

export type CardPhoto = { url: string; caption: string; category: string | null };

export type PhotographerCard = Pick<
  Photographer,
  "id" | "slug" | "display_name" | "city" | "specialties" | "portrait_url" | "starting_rate_cents" | "years_experience"
> & { rating: number | null; reviewCount: number; photos: CardPhoto[] };

const CARD_COLUMNS = "id, slug, display_name, city, specialties, portrait_url, starting_rate_cents, years_experience";

/** Cards show work, not faces: attach each photographer's ratings and first few portfolio photos. */
const PHOTOS_PER_CARD = 6;
async function withRatings<T extends { id: string }>(rows: T[]) {
  type Out = T & { rating: number | null; reviewCount: number; photos: CardPhoto[] };
  if (!rows.length) return [] as Out[];
  const supabase = createPublicClient();
  const ids = rows.map((r) => r.id);
  const [{ data }, { data: items }] = await Promise.all([
    supabase.from("photographer_ratings").select("photographer_id, average, count").in("photographer_id", ids),
    supabase.from("portfolio_items").select("photographer_id, image_url, caption, category, position").in("photographer_id", ids).order("position"),
  ]);
  const byId = new Map((data ?? []).map((r) => [r.photographer_id, r]));
  const photos = new Map<string, CardPhoto[]>();
  for (const it of items ?? []) {
    const list = photos.get(it.photographer_id) ?? [];
    if (list.length < PHOTOS_PER_CARD) list.push({ url: it.image_url, caption: it.caption, category: it.category });
    photos.set(it.photographer_id, list);
  }
  return rows.map((r) => ({
    ...r,
    rating: byId.get(r.id)?.average ?? null,
    reviewCount: byId.get(r.id)?.count ?? 0,
    photos: photos.get(r.id) ?? [],
  })) as Out[];
}

export type SearchFilters = { city?: string; type?: string; min?: number; max?: number; yrs?: number };

export async function searchPhotographers(filters: SearchFilters): Promise<PhotographerCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("photographers");

  let q = createPublicClient().from("photographer_profiles").select(CARD_COLUMNS).eq("published", true);
  if (filters.city) q = q.eq("city", filters.city);
  if (filters.type) q = q.contains("specialties", [filters.type]);
  if (filters.min) q = q.gte("starting_rate_cents", filters.min * 100);
  if (filters.max) q = q.lte("starting_rate_cents", filters.max * 100);
  if (filters.yrs) q = q.gte("years_experience", filters.yrs);
  const { data } = await q.order("years_experience", { ascending: false }).limit(60);
  return withRatings(data ?? []);
}

const HERO_PHOTOS = 5;

/**
 * Home page photographs. Everyone's lead photograph first, then second photographs if there
 * are few photographers. Which photographer comes first changes each month.
 */
export async function heroPhotos() {
  "use cache";
  cacheLife("hours");
  cacheTag("photographers");

  const supabase = createPublicClient();
  const { data: people } = await supabase
    .from("photographer_profiles")
    .select("id, slug, display_name")
    .eq("published", true)
    .order("created_at");
  if (!people?.length) return [];
  const { data: items } = await supabase
    .from("portfolio_items")
    .select("photographer_id, image_url, caption, position")
    .in("photographer_id", people.map((p) => p.id))
    .order("position");

  const work = people
    .map((p) => ({ name: p.display_name, slug: p.slug, items: (items ?? []).filter((it) => it.photographer_id === p.id) }))
    .filter((p) => p.items.length);
  if (!work.length) return [];
  const now = new Date();
  const first = (now.getUTCFullYear() * 12 + now.getUTCMonth()) % work.length;
  const order = [...work.slice(first), ...work.slice(0, first)];

  const photos = Array.from({ length: HERO_PHOTOS }, (_, round) =>
    order.flatMap((p) => (p.items[round] ? [{ url: p.items[round].image_url, caption: p.items[round].caption, name: p.name, slug: p.slug }] : [])),
  ).flat();
  return photos.filter((ph, i) => photos.findIndex((x) => x.url === ph.url) === i).slice(0, HERO_PHOTOS);
}

export type PublicReview = { id: string; rating: number; body: string; created_at: string; reviewer: string; event_type: string };

export async function getPhotographerPage(slug: string) {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicClient();
  const { data: photographer } = await supabase.from("photographer_profiles").select("*").eq("slug", slug).eq("published", true).maybeSingle();
  if (!photographer) return null;
  cacheTag(`photographer-${photographer.id}`);

  const [{ data: items }, { data: reviews }, { data: rating }] = await Promise.all([
    supabase.from("portfolio_items").select("*").eq("photographer_id", photographer.id).order("position"),
    supabase
      .from("reviews")
      .select("id, rating, body, created_at, client_id, booking_id")
      .eq("photographer_id", photographer.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("photographer_ratings").select("average, count").eq("photographer_id", photographer.id).maybeSingle(),
  ]);

  // Reviewer names live in profiles (members-only). Expose first name + initial only.
  let publicReviews: PublicReview[] = [];
  if (reviews?.length) {
    const admin = createAdminClient();
    const [{ data: people }, { data: bookings }] = await Promise.all([
      admin.from("profiles").select("id, full_name").in("id", [...new Set(reviews.map((r) => r.client_id))]),
      admin.from("bookings").select("id, event_type").in("id", reviews.map((r) => r.booking_id)),
    ]);
    const names = new Map((people ?? []).map((p) => [p.id, p.full_name]));
    const kinds = new Map((bookings ?? []).map((b) => [b.id, b.event_type]));
    publicReviews = reviews.map((r) => {
      const [first = "A client", last] = (names.get(r.client_id) ?? "").split(/\s+/);
      return {
        id: r.id,
        rating: r.rating,
        body: r.body,
        created_at: r.created_at,
        reviewer: last ? `${first} ${last[0]}.` : first,
        event_type: kinds.get(r.booking_id) ?? "",
      };
    });
  }

  return {
    photographer,
    items: items ?? [],
    reviews: publicReviews,
    rating: rating ? { average: rating.average, count: rating.count } : null,
  };
}
