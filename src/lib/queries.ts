import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "./supabase/public";
import { createAdminClient } from "./supabase/admin";
import type { Database } from "./supabase/database.types";

type Photographer = Database["public"]["Tables"]["photographer_profiles"]["Row"];
export type PortfolioItem = Database["public"]["Tables"]["portfolio_items"]["Row"];

export type PhotographerCard = Pick<
  Photographer,
  "id" | "slug" | "display_name" | "city" | "specialties" | "portrait_url" | "starting_rate_cents" | "years_experience"
> & { rating: number | null; reviewCount: number; photos: { url: string; caption: string }[] };

const CARD_COLUMNS = "id, slug, display_name, city, specialties, portrait_url, starting_rate_cents, years_experience";

/** Cards show work, not faces: attach each photographer's ratings and first few portfolio photos. */
const PHOTOS_PER_CARD = 6;
async function withRatings<T extends { id: string }>(rows: T[]) {
  type Out = T & { rating: number | null; reviewCount: number; photos: { url: string; caption: string }[] };
  if (!rows.length) return [] as Out[];
  const supabase = createPublicClient();
  const ids = rows.map((r) => r.id);
  const [{ data }, { data: items }] = await Promise.all([
    supabase.from("photographer_ratings").select("photographer_id, average, count").in("photographer_id", ids),
    supabase.from("portfolio_items").select("photographer_id, image_url, caption, position").in("photographer_id", ids).order("position"),
  ]);
  const byId = new Map((data ?? []).map((r) => [r.photographer_id, r]));
  const photos = new Map<string, { url: string; caption: string }[]>();
  for (const it of items ?? []) {
    const list = photos.get(it.photographer_id) ?? [];
    if (list.length < PHOTOS_PER_CARD) list.push({ url: it.image_url, caption: it.caption });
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

export async function featuredPhotographers(city: string): Promise<PhotographerCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("photographers");

  const supabase = createPublicClient();
  const { data: local } = await supabase
    .from("photographer_profiles")
    .select(CARD_COLUMNS)
    .eq("published", true)
    .eq("city", city)
    .order("years_experience", { ascending: false })
    .limit(8);
  let rows = local ?? [];
  if (rows.length < 4) {
    const { data: more } = await supabase
      .from("photographer_profiles")
      .select(CARD_COLUMNS)
      .eq("published", true)
      .neq("city", city)
      .order("years_experience", { ascending: false })
      .limit(8 - rows.length);
    rows = [...rows, ...(more ?? [])];
  }
  return withRatings(rows);
}

/**
 * Home page photograph. One still image that changes each month, taken from a
 * different photographer's lead frame (rotates through published photographers).
 */
export async function photoOfTheMonth() {
  "use cache";
  cacheLife("hours");
  cacheTag("photographers");

  const supabase = createPublicClient();
  const { data: people } = await supabase
    .from("photographer_profiles")
    .select("id, slug, display_name")
    .eq("published", true)
    .order("created_at");
  if (!people?.length) return null;
  const { data: leads } = await supabase
    .from("portfolio_items")
    .select("photographer_id, image_url, caption, position")
    .in("photographer_id", people.map((p) => p.id))
    .order("position");
  const lead = new Map<string, { image_url: string; caption: string }>();
  for (const it of leads ?? []) if (!lead.has(it.photographer_id)) lead.set(it.photographer_id, it);
  const withWork = people.filter((p) => lead.has(p.id));
  if (!withWork.length) return null;
  const now = new Date();
  const p = withWork[(now.getUTCFullYear() * 12 + now.getUTCMonth()) % withWork.length];
  const it = lead.get(p.id)!;
  return {
    url: it.image_url,
    caption: it.caption,
    name: p.display_name,
    slug: p.slug,
    month: now.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
  };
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
