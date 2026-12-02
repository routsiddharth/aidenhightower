import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";
import { requestToday } from "@/lib/today";
import { stripeEnabled } from "@/lib/stripe";
import { threadSubject } from "@/lib/threads";
import { googleCalendarUrl } from "@/lib/calendar";
import { Conversation, type QuoteView } from "./conversation";

export default function ThreadRoute({ params }: PageProps<"/messages/[id]">) {
  return (
    <Suspense fallback={<div className="flex-1 animate-pulse" />}>
      {params.then(({ id }) => (
        <Thread id={id} />
      ))}
    </Suspense>
  );
}

async function Thread({ id }: { id: string }) {
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const viewer = await requireViewer(`/messages/${id}`);
  const supabase = await createClient();

  const { data: thread } = await supabase
    .from("threads")
    .select(
      "*, client:profiles!threads_client_id_fkey(full_name, avatar_url), photographer:photographer_profiles!threads_photographer_id_fkey(display_name, portrait_url, slug)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!thread) notFound();

  const [{ data: messages }, { data: quotes }, { data: booking }] = await Promise.all([
    supabase.from("messages").select("id, sender_id, kind, body, quote_id, created_at").eq("thread_id", id).order("created_at"),
    supabase.from("quotes").select("*").eq("thread_id", id).order("created_at", { ascending: false }),
    supabase.from("bookings").select("*").eq("thread_id", id).maybeSingle(),
  ]);

  const role = thread.photographer_id === viewer.id ? "photographer" : "client";
  const photographerName = thread.photographer?.display_name ?? "the photographer";
  const clientName = thread.client?.full_name || "your client";
  const quoteViews: QuoteView[] = (quotes ?? []).map((q) => ({
    id: q.id,
    amount_cents: q.amount_cents,
    hours: Number(q.hours),
    event_date: q.event_date,
    start_time: q.start_time,
    notes: q.notes,
    status: q.status,
  }));

  const calendar = booking
    ? {
        google: googleCalendarUrl({
          uid: booking.id,
          title: `${booking.event_type} — ${role === "client" ? photographerName : clientName}`,
          date: booking.event_date,
          start: booking.start_time,
          hours: Number(booking.hours),
          location: booking.location,
          description: `Portfolio booking ${booking.reference}`,
        }),
        ics: `/api/bookings/${booking.id}/ics`,
      }
    : null;

  return (
    <Conversation
      key={thread.id}
      threadId={thread.id}
      viewerId={viewer.id}
      role={role}
      other={
        role === "client"
          ? { name: photographerName, avatar: thread.photographer?.portrait_url ?? null, href: `/p/${thread.photographer?.slug}` }
          : { name: clientName, avatar: thread.client?.avatar_url ?? null, href: null }
      }
      firstNames={{ photographer: photographerName.split(" ")[0], client: clientName.split(" ")[0] }}
      subject={threadSubject(thread)}
      initialMessages={messages ?? []}
      quotes={quoteViews}
      booking={booking ? { reference: booking.reference, amount_cents: booking.amount_cents } : null}
      calendar={calendar}
      quoteDefaults={{ event_date: thread.event_date ?? "" }}
      today={await requestToday()}
      needsPayoutSetup={role === "photographer" && stripeEnabled() && !viewer.photographer?.stripe_onboarded}
    />
  );
}
