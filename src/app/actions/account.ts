"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";

export type FormState = { error?: string; ok?: string } | undefined;

function safeNext(next: unknown, fallback = "/") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (error) return { error: "That email and password don't match." };
  redirect(safeNext(form.get("next")));
}

const signUpSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.email("Please enter a valid email."),
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(["client", "photographer"]),
});

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { full_name, email, password, role } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name }, emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm` },
  });
  if (error) return { error: error.message };
  if (!data.session) return { ok: "Check your email to confirm your account, then log in." };

  redirect(role === "photographer" ? "/profile/photographer" : safeNext(form.get("next")));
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
