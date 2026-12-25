"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: unknown, fallback = "/") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** Starts Google sign-in. New and returning users go through the same flow. */
export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"));
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const origin = (await headers()).get("origin") ?? site;
  // Google may only return to the main address, and the session cookie has to be set there too.
  // Someone on another production URL (a Vercel deployment link) continues from the main site.
  if (process.env.VERCEL_ENV === "production" && site && origin !== new URL(site).origin) {
    redirect(`${new URL(site).origin}/login?next=${encodeURIComponent(next)}`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/login?error=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function switchMode(form: FormData) {
  const viewer = await requireViewer();
  const mode = form.get("mode") === "photographer" && viewer.photographer ? "photographer" : "client";
  const supabase = await createClient();
  await supabase.from("profiles").update({ active_mode: mode }).eq("id", viewer.id);
  revalidatePath("/", "layout");
  redirect(mode === "photographer" ? "/profile" : "/");
}

const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your name.").max(80),
  city: z.string().trim().min(2).max(60),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer("/profile/edit");
  const parsed = profileSchema.safeParse({ full_name: form.get("full_name"), city: form.get("city") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const update: { full_name: string; city: string; avatar_url?: string } = parsed.data;
  const avatarUrl = String(form.get("avatar_url") ?? "");
  if (avatarUrl) update.avatar_url = avatarUrl;

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", viewer.id);
  if (error) return { error: "Couldn't save your profile. Try again." };
  revalidatePath("/", "layout");
  redirect("/profile");
}
