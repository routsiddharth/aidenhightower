import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Viewer } from "@/lib/viewer";

export type ThreadSummary = {
  id: string;
  name: string;
  avatar: string | null;
  event_type: string;
  event_date: string | null;
  location: string;
  status: string;
  last_message_at: string;
  unread: boolean;
  preview: string;
};

export async function listThreads(viewer: Viewer): Promise<ThreadSummary[]> {
  const supabase = await createClient();
  const asPhotographer = viewer.mode === "photographer";
  const { data: threads } = await supabase
    .from("threads")
    .select(
      "*, client:profiles!threads_client_id_fkey(full_name, avatar_url), photographer:photographer_profiles!threads_photographer_id_fkey(display_name, portrait_url)",
    )
    .eq(asPhotographer ? "photographer_id" : "client_id", viewer.id)
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (!threads?.length) return [];

  const { data: recent } = await supabase
    .from("messages")
    .select("thread_id, sender_id, body, kind, created_at")
    .in(
      "thread_id",
      threads.map((t) => t.id),
    )
    .order("created_at", { ascending: false })
    .limit(400);
  const latest = new Map<string, { sender_id: string; body: string; kind: string }>();
  for (const m of recent ?? []) if (!latest.has(m.thread_id)) latest.set(m.thread_id, m);

  return threads.map((t) => {
    const last = latest.get(t.id);
    const preview = !last
      ? "No messages yet"
      : last.kind === "quote"
        ? "Sent a quote"
        : `${last.sender_id === viewer.id && last.kind === "text" ? "You: " : ""}${last.body}`;
    return {
      id: t.id,
      name: asPhotographer ? t.client?.full_name || "Client" : t.photographer?.display_name || "Photographer",
      avatar: asPhotographer ? (t.client?.avatar_url ?? null) : (t.photographer?.portrait_url ?? null),
      event_type: t.event_type,
      event_date: t.event_date,
      location: t.location,
      status: t.status,
      last_message_at: t.last_message_at,
      unread: asPhotographer ? t.last_message_at > t.photographer_last_read_at : t.last_message_at > t.client_last_read_at,
      preview,
    };
  });
}
