import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "./supabase/server";
import type { Database } from "./supabase/database.types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type PhotographerProfile = Database["public"]["Tables"]["photographer_profiles"]["Row"];

export type Viewer = {
  id: string;
  email: string;
  profile: Profile;
  photographer: PhotographerProfile | null;
  /** The mode the person is acting in right now. */
  mode: "client" | "photographer";
};

/** The signed-in person, or null. Cached per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Auth is per-request (cookies + token expiry clock), never part of a prerendered shell.
  await connection();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const [{ data: profile }, { data: photographer }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", auth.user.id).single(),
    supabase.from("photographer_profiles").select("*").eq("id", auth.user.id).maybeSingle(),
  ]);
  if (!profile) return null;

  const mode = photographer && profile.active_mode === "photographer" ? "photographer" : "client";
  return { id: auth.user.id, email: auth.user.email ?? "", profile, photographer, mode };
});

export async function requireViewer(next = "/") {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

/** Threads with activity the viewer hasn't seen, in their current mode. */
export const getUnreadCount = cache(async (viewer: Viewer) => {
  const supabase = await createClient();
  const isPhotographer = viewer.mode === "photographer";
  const { data } = await supabase
    .from("threads")
    .select("last_message_at, client_last_read_at, photographer_last_read_at")
    .eq(isPhotographer ? "photographer_id" : "client_id", viewer.id);
  return (data ?? []).filter((t) =>
    isPhotographer ? t.last_message_at > t.photographer_last_read_at : t.last_message_at > t.client_last_read_at,
  ).length;
});
