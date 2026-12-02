"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";
import { sendEmail, siteUrl } from "@/lib/email";
import { stripeEnabled } from "@/lib/stripe";
import { MIN_QUOTE_CENTS } from "@/lib/constants";
import { clock, hoursLabel, longDate, money, todayISO } from "@/lib/format";
import type { FormState } from "./account";

async function emailOf(userId: string) {
  const { data } = await createAdminClient().auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}

/** Acting as a client means the conversation should show up in client view. */
async function ensureClientMode(viewerId: string, mode: string) {
  if (mode !== "client") await createAdminClient().from("profiles").update({ active_mode: "client" }).eq("id", viewerId);
}

const inquirySchema = z.object({
  photographer_id: z.guid(),
  event_type: z.string().trim().min(2).max(60),
  event_date: z.iso.date("Pick a date."),
  location: z.string().trim().min(2, "Where is it?").max(120),
  message: z.string().trim().min(5, "Add a short note about what you need.").max(2000),
});

/** "Request a quote": opens a thread whose subject is event type, date, and location. */
export async function requestQuote(_: FormState, form: FormData): Promise<FormState> {
  const parsed = inquirySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const input = parsed.data;
  const viewer = await requireViewer();
  if (input.photographer_id === viewer.id) return { error: "You can't request a quote from yourself." };
  if (input.event_date < todayISO()) return { error: "That date has already passed." };

  const admin = createAdminClient();
  const { data: photographer } = await admin
    .from("photographer_profiles")
    .select("id, display_name, published")
    .eq("id", input.photographer_id)
    .single();
  if (!photographer?.published) return { error: "This photographer isn't taking requests right now." };

  const [{ count: blocked }, { count: booked }] = await Promise.all([
    admin.from("blocked_dates").select("day", { count: "exact", head: true }).eq("photographer_id", photographer.id).eq("day", input.event_date),
    admin
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("photographer_id", photographer.id)
      .eq("event_date", input.event_date)
      .neq("status", "cancelled"),
  ]);
  if (blocked || booked)
    return { error: `${photographer.display_name.split(" ")[0]} isn't available on that date. Try another day.` };

  const { data: thread, error } = await admin
    .from("threads")
    .insert({
      client_id: viewer.id,
      photographer_id: photographer.id,
      event_type: input.event_type,
      event_date: input.event_date,
      location: input.location,
    })
    .select("id")
    .single();
  if (error || !thread) return { error: "Couldn't start the conversation. Try again." };

  await admin.from("messages").insert({ thread_id: thread.id, sender_id: viewer.id, body: input.message });
  await ensureClientMode(viewer.id, viewer.mode);

  const to = await emailOf(photographer.id);
  if (to) {
    await sendEmail({
      to,
      subject: `New quote request: ${input.event_type}, ${longDate(input.event_date)}`,
      heading: `${viewer.profile.full_name || "A client"} would like a quote`,
      lines: [`${input.event_type} — ${longDate(input.event_date)} — ${input.location}`, `"${input.message}"`],
      cta: { label: "Reply and send a quote", url: siteUrl(`/messages/${thread.id}`) },
    });
  }
  redirect(`/messages/${thread.id}`);
}

/** "Message" button: reuse the open conversation with this photographer, or start one. */
export async function messagePhotographer(form: FormData) {
  const photographerId = z.guid().parse(form.get("photographer_id"));
  const viewer = await requireViewer();
  if (photographerId === viewer.id) redirect("/messages");

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("threads")
    .select("id")
    .eq("client_id", viewer.id)
    .eq("photographer_id", photographerId)
    .in("status", ["inquiry", "quoted"])
    .order("last_message_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  await ensureClientMode(viewer.id, viewer.mode);
  if (existing) redirect(`/messages/${existing.id}`);

  const { data: photographer } = await admin.from("photographer_profiles").select("published").eq("id", photographerId).single();
  if (!photographer?.published) redirect("/photographers");
  const { data: thread } = await admin
    .from("threads")
    .insert({ client_id: viewer.id, photographer_id: photographerId })
    .select("id")
    .single();
  redirect(thread ? `/messages/${thread.id}` : "/messages");
}

const quoteSchema = z.object({
  thread_id: z.guid(),
  amount: z.coerce.number().min(MIN_QUOTE_CENTS / 100, `Quotes start at ${money(MIN_QUOTE_CENTS)}.`).max(100000),
  hours: z.coerce.number().min(0.5, "At least half an hour.").max(24),
  event_date: z.iso.date("Pick the date."),
  start_time: z.iso.time("Pick a start time."),
  notes: z.string().trim().max(1000).default(""),
});

/** Photographer names their price. Replaces any earlier quote in the thread. */
export async function sendQuote(_: FormState, form: FormData): Promise<FormState> {
  const parsed = quoteSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const q = parsed.data;
  const viewer = await requireViewer();
  if (!viewer.photographer) return { error: "Only photographers can send quotes." };
  if (q.event_date < todayISO()) return { error: "That date has already passed." };
  if (stripeEnabled() && !viewer.photographer.stripe_onboarded)
    return { error: "Set up payouts first (Profile → Get paid) so clients can pay you." };

  const admin = createAdminClient();
  const { data: thread } = await admin.from("threads").select("*").eq("id", q.thread_id).single();
  if (!thread || thread.photographer_id !== viewer.id) return { error: "Conversation not found." };
  if (thread.status === "booked" || thread.status === "closed") return { error: "This booking is already paid." };

  await admin.from("quotes").update({ status: "superseded" }).eq("thread_id", thread.id).eq("status", "sent");
  const amount_cents = Math.round(q.amount * 100);
  const { data: quote, error } = await admin
    .from("quotes")
    .insert({
      thread_id: thread.id,
      photographer_id: viewer.id,
      amount_cents,
      hours: q.hours,
      event_date: q.event_date,
      start_time: q.start_time,
      notes: q.notes,
    })
    .select("id")
    .single();
  if (error || !quote) return { error: "Couldn't send the quote. Try again." };

  await Promise.all([
    admin.from("messages").insert({ thread_id: thread.id, sender_id: viewer.id, kind: "quote", body: "Quote sent", quote_id: quote.id }),
    admin.from("threads").update({ status: "quoted", event_date: q.event_date }).eq("id", thread.id),
  ]);

  const to = await emailOf(thread.client_id);
  if (to) {
    await sendEmail({
      to,
      subject: `${viewer.photographer.display_name} sent you a quote — ${money(amount_cents)}`,
      heading: `Your quote from ${viewer.photographer.display_name}`,
      lines: [
        `${money(amount_cents)} for ${hoursLabel(q.hours)} on ${longDate(q.event_date)}, starting at ${clock(q.start_time)}.`,
        ...(q.notes ? [q.notes] : []),
        "Accept it from your messages to confirm the booking.",
      ],
      cta: { label: "Review and book", url: siteUrl(`/messages/${thread.id}`) },
    });
  }
  refresh();
  return { ok: "Quote sent." };
}

/** Clears the unread marker for whichever side of the thread the viewer is on. */
export async function markThreadRead(threadId: string) {
  const viewer = await requireViewer();
  const admin = createAdminClient();
  const { data: thread } = await admin.from("threads").select("client_id, photographer_id").eq("id", threadId).single();
  if (!thread) return;
  const now = new Date().toISOString();
  if (thread.client_id === viewer.id) await admin.from("threads").update({ client_last_read_at: now }).eq("id", threadId);
  else if (thread.photographer_id === viewer.id)
    await admin.from("threads").update({ photographer_last_read_at: now }).eq("id", threadId);
}
