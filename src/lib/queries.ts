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
> & { rating: number | null; reviewCount: number };

const CARD_COLUMNS = "id, slug, display_name, city, specialties, portrait_url, starting_rate_cents, years_experience";

async function withRatings<T extends { id: string }>(rows: T[]) {
  if (!rows.length) return [] as (T & { rating: number | null; reviewCount: number })[];
  const { data } = await createPublicClient()
    .from("photographer_ratings")
    .select("photographer_id, average, count")
    .in(
      "photographer_id",
      rows.map((r) => r.id),
    );
  const byId = new Map((data ?? []).map((r) => [r.photographer_id, r]));
  return rows.map((r) => ({
    ...r,
    rating: byId.get(r.id)?.average ?? null,
    reviewCount: byId.get(r.id)?.count ?? 0,
  }));
}

export type SearchFilters = { city?: string; type?: string; min?: number; max?: number };

export async function searchPhotographers(filters: SearchFilters): Promise<PhotographerCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("photographers");

  let q = createPublicClient().from("photographer_profiles").select(CARD_COLUMNS).eq("published", true);
  if (filters.city) q = q.eq("city", filters.city);
  if (filters.type) q = q.contains("specialties", [filters.type]);
  if (filters.min) q = q.gte("starting_rate_cents", filters.min * 100);
  if (filters.max) q = q.lte("starting_rate_cents", filters.max * 100);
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
