import "server-only";
import { randomInt } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { platformFeeCents } from "./stripe";
import { sendEmail, siteUrl } from "./email";
import { clock, hoursLabel, longDate, money } from "./format";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function reference() {
  return `PF-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
}

type Payment = {
  threadId: string;
  quoteId: string;
  amountCents: number;
  checkoutSessionId?: string;
  paymentIntentId?: string;
  chargeId?: string;
};

/**
 * Turns a paid quote into a booking. Idempotent: the Stripe webhook and the
 * success page can both call it for the same payment.
 */
export async function fulfillBooking(p: Payment) {
  const admin = createAdminClient();
  const { data: existing } = await admin.from("bookings").select("id, reference").eq("thread_id", p.threadId).maybeSingle();
  if (existing) return existing;

  const [{ data: thread }, { data: quote }] = await Promise.all([
    admin.from("threads").select("*").eq("id", p.threadId).single(),
    admin.from("quotes").select("*").eq("id", p.quoteId).single(),
  ]);
  if (!thread || !quote || quote.thread_id !== thread.id) throw new Error(`Cannot fulfill: thread ${p.threadId} / quote ${p.quoteId}`);
  if (quote.amount_cents !== p.amountCents) throw new Error(`Paid ${p.amountCents} but quote is ${quote.amount_cents}`);

  const { data: booking, error } = await admin
    .from("bookings")
    .insert({
      reference: reference(),
      thread_id: thread.id,
      quote_id: quote.id,
      client_id: thread.client_id,
      photographer_id: thread.photographer_id,
      event_type: thread.event_type,
      event_date: quote.event_date,
      start_time: quote.start_time,
      hours: quote.hours,
      location: thread.location,
      amount_cents: quote.amount_cents,
      platform_fee_cents: platformFeeCents(quote.amount_cents),
      stripe_checkout_session_id: p.checkoutSessionId ?? null,
      stripe_payment_intent_id: p.paymentIntentId ?? null,
      stripe_charge_id: p.chargeId ?? null,
    })
    .select("id, reference")
    .single();

  if (error) {
    // Lost a race with a concurrent fulfillment: return the winner.
    const { data: winner } = await admin.from("bookings").select("id, reference").eq("thread_id", p.threadId).maybeSingle();
    if (winner) return winner;
    throw error;
  }

  await Promise.all([
    admin.from("quotes").update({ status: "accepted" }).eq("id", quote.id),
    admin.from("quotes").update({ status: "superseded" }).eq("thread_id", thread.id).eq("status", "sent").neq("id", quote.id),
    admin.from("threads").update({ status: "booked", event_date: quote.event_date }).eq("id", thread.id),
    admin.from("messages").insert({
      thread_id: thread.id,
      sender_id: thread.client_id,
      kind: "system",
      body: `Booking confirmed and paid — ${money(quote.amount_cents)}. Ref. ${booking.reference}.`,
    }),
  ]);

  const [{ data: client }, { data: photographer }, clientAuth, photographerAuth] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", thread.client_id).single(),
    admin.from("photographer_profiles").select("display_name").eq("id", thread.photographer_id).single(),
    admin.auth.admin.getUserById(thread.client_id),
    admin.auth.admin.getUserById(thread.photographer_id),
  ]);
  const when = `${longDate(quote.event_date)}, ${clock(quote.start_time)} · ${hoursLabel(Number(quote.hours))}`;
  const clientEmail = clientAuth.data.user?.email;
  const photographerEmail = photographerAuth.data.user?.email;
  await Promise.all([
    clientEmail &&
      sendEmail({
        to: clientEmail,
        subject: `You're booked with ${photographer?.display_name} — ${booking.reference}`,
        heading: "Your booking is confirmed",
        lines: [
          `${thread.event_type} with ${photographer?.display_name}`,
          when,
          thread.location,
          `Paid in full: ${money(quote.amount_cents)}. Reference ${booking.reference}.`,
          "All bookings are final and non-refundable.",
        ],
        cta: { label: "View booking", url: siteUrl("/profile") },
      }),
    photographerEmail &&
      sendEmail({
        to: photographerEmail,
        subject: `New booking: ${thread.event_type}, ${longDate(quote.event_date)}`,
        heading: `${client?.full_name || "Your client"} booked you`,
        lines: [
          when,
          thread.location,
          `${money(quote.amount_cents)} paid. Your payout is sent the day after the shoot.`,
        ],
        cta: { label: "Open conversation", url: siteUrl(`/messages/${thread.id}`) },
      }),
  ]);
  return booking;
}

export function payoutCents(b: { amount_cents: number; platform_fee_cents: number }) {
  return b.amount_cents - b.platform_fee_cents;
}
