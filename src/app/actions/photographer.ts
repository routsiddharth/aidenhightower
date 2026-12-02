"use server";

import { redirect } from "next/navigation";
import { refresh, revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";
import { SPECIALTIES } from "@/lib/constants";
import { slugify } from "@/lib/format";
import type { FormState } from "./account";

function bust(photographerId: string) {
  updateTag("photographers");
  updateTag(`photographer-${photographerId}`);
}

const profileSchema = z.object({
  display_name: z.string().trim().min(2, "Add the name clients will see.").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{3,60}$/, "Page address: 3+ letters, numbers or dashes."),
  city: z.string().trim().min(2).max(60),
  specialties: z.array(z.enum(SPECIALTIES)).min(1, "Pick at least one type of photography."),
  starting_rate: z.coerce.number().min(10, "Starting rate must be at least $10/hr.").max(5000),
  years_experience: z.coerce.number().int().min(0).max(70),
  reply_time: z.string().trim().min(2).max(40),
  bio: z.string().trim().min(20, "Write a couple of sentences about your work.").max(2000),
  portrait_url: z.string().url().or(z.literal("")),
  published: z.boolean(),
});

export async function savePhotographerProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer("/profile/photographer");
  const parsed = profileSchema.safeParse({
    ...Object.fromEntries(form),
    slug: form.get("slug") || slugify(String(form.get("display_name") ?? "")),
    specialties: form.getAll("specialties"),
    published: form.get("published") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { starting_rate, portrait_url, ...rest } = parsed.data;
  const row = { ...rest, starting_rate_cents: Math.round(starting_rate * 100), portrait_url: portrait_url || null };

  const supabase = await createClient();
  const { error } = viewer.photographer
    ? await supabase.from("photographer_profiles").update(row).eq("id", viewer.id)
    : await supabase.from("photographer_profiles").insert({ id: viewer.id, ...row });
  if (error) {
    if (error.code === "23505") return { error: "That page address is taken. Try another." };
    return { error: "Couldn't save. Please try again." };
  }
  if (viewer.photographer && viewer.photographer.slug !== rest.slug) {
    // Old address must stop serving the profile.
    updateTag(`photographer-${viewer.id}`);
  }
  await supabase.from("profiles").update({ active_mode: "photographer" }).eq("id", viewer.id);
  bust(viewer.id);
  revalidatePath("/", "layout");
  redirect(viewer.photographer ? "/profile" : "/profile/portfolio?welcome=1");
}

const storagePath = z.string().regex(/^[0-9a-f-]{36}\/portfolio\/[\w.-]+$/);

export async function addPortfolioItems(paths: string[]) {
  const viewer = await requireViewer("/profile/portfolio");
  if (!viewer.photographer) throw new Error("Not a photographer");
  const valid = paths.filter((p) => storagePath.safeParse(p).success && p.startsWith(`${viewer.id}/`));
  if (!valid.length) return;

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("portfolio_items")
    .select("position")
    .eq("photographer_id", viewer.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const start = (last?.position ?? -1) + 1;
  const rows = valid.map((path, i) => ({
    photographer_id: viewer.id,
    storage_path: path,
    image_url: supabase.storage.from("images").getPublicUrl(path).data.publicUrl,
    position: start + i,
    category: viewer.photographer!.specialties[0] ?? null,
  }));
  await supabase.from("portfolio_items").insert(rows);
  bust(viewer.id);
  refresh();
}

export async function updatePortfolioItem(id: string, patch: { caption?: string; category?: string | null }) {
  const viewer = await requireViewer("/profile/portfolio");
  const clean = {
    ...(patch.caption !== undefined && { caption: patch.caption.slice(0, 200) }),
    ...(patch.category !== undefined && { category: patch.category && (SPECIALTIES as readonly string[]).includes(patch.category) ? patch.category : null }),
  };
  const supabase = await createClient();
  await supabase.from("portfolio_items").update(clean).eq("id", id).eq("photographer_id", viewer.id);
  bust(viewer.id);
}

export async function deletePortfolioItem(id: string) {
  const viewer = await requireViewer("/profile/portfolio");
  const supabase = await createClient();
  const { data } = await supabase.from("portfolio_items").delete().eq("id", id).eq("photographer_id", viewer.id).select("storage_path").maybeSingle();
  if (data?.storage_path) await supabase.storage.from("images").remove([data.storage_path]);
  bust(viewer.id);
  refresh();
}

export async function reorderPortfolio(ids: string[]) {
  const viewer = await requireViewer("/profile/portfolio");
  const parsed = z.array(z.guid()).max(500).parse(ids);
  const supabase = await createClient();
  await Promise.all(
    parsed.map((id, position) => supabase.from("portfolio_items").update({ position }).eq("id", id).eq("photographer_id", viewer.id)),
  );
  bust(viewer.id);
}

export async function toggleBlockedDate(day: string) {
  const viewer = await requireViewer("/profile/calendar");
  if (!viewer.photographer || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const supabase = await createClient();
  const { data: existing } = await supabase.from("blocked_dates").select("day").eq("photographer_id", viewer.id).eq("day", day).maybeSingle();
  if (existing) await supabase.from("blocked_dates").delete().eq("photographer_id", viewer.id).eq("day", day);
  else await supabase.from("blocked_dates").insert({ photographer_id: viewer.id, day });
  refresh();
}

const reviewSchema = z.object({
  booking_id: z.guid(),
  rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5),
  body: z.string().trim().max(2000).default(""),
});

export async function leaveReview(_: FormState, form: FormData): Promise<FormState> {
  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const viewer = await requireViewer("/profile");
  const admin = createAdminClient();
  const { data: booking } = await admin.from("bookings").select("*").eq("id", parsed.data.booking_id).single();
  if (!booking || booking.client_id !== viewer.id) return { error: "Booking not found." };
  if (booking.status !== "completed" && booking.status !== "paid_out") return { error: "You can review once the shoot is done." };
  const { error } = await admin.from("reviews").insert({
    booking_id: booking.id,
    photographer_id: booking.photographer_id,
    client_id: viewer.id,
    rating: parsed.data.rating,
    body: parsed.data.body,
  });
  if (error) return { error: error.code === "23505" ? "You've already reviewed this booking." : "Couldn't save your review." };
  bust(booking.photographer_id);
  refresh();
  return { ok: "Thanks for your review." };
}
