import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";
import { fulfillBooking } from "@/lib/bookings";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { googleCalendarUrl } from "@/lib/calendar";
import { clock, hoursLabel, longDate, money } from "@/lib/format";

export const metadata: Metadata = { title: "You're booked" };

export default function SuccessRoute({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="page max-w-2xl pt-10">
      <Suspense fallback={<div className="card h-72 animate-pulse" />}>
        {searchParams.then((sp) => (
          <Success sessionId={typeof sp.session_id === "string" ? sp.session_id : null} threadId={typeof sp.thread === "string" ? sp.thread : null} />
        ))}
      </Suspense>
    </div>
  );
}

async function Success({ sessionId, threadId: threadParam }: { sessionId: string | null; threadId: string | null }) {
  const viewer = await requireViewer("/profile");
  let threadId = threadParam;

  // Don't wait on the webhook: confirm the session directly (fulfillment is idempotent).
  if (sessionId && stripeEnabled()) {
    const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
    const meta = session.metadata ?? {};
    if (session.payment_status === "paid" && meta.thread_id && meta.quote_id) {
      const pi = typeof session.payment_intent === "object" ? session.payment_intent : null;
      await fulfillBooking({
        threadId: meta.thread_id,
        quoteId: meta.quote_id,
        amountCents: session.amount_total ?? 0,
        checkoutSessionId: session.id,
        paymentIntentId: pi?.id,
        chargeId: typeof pi?.latest_charge === "string" ? pi.latest_charge : pi?.latest_charge?.id,
      });
    }
    threadId = meta.thread_id ?? null;
  }

  const { data: booking } = threadId
    ? await createAdminClient()
        .from("bookings")
        .select("*, photographer:photographer_profiles!bookings_photographer_id_fkey(display_name)")
        .eq("thread_id", threadId)
        .eq("client_id", viewer.id)
        .maybeSingle()
    : { data: null };

  if (!booking) {
    return (
      <div className="card p-8 text-center">
        <p className="text-2xl">We&rsquo;re confirming your payment…</p>
        <p className="mt-2 italic text-muted">This usually takes a few seconds. Your booking will appear on your profile.</p>
        <Link href="/profile" className="btn btn-outline mt-5">
          Go to your profile
        </Link>
      </div>
    );
  }

  const name = booking.photographer?.display_name ?? "your photographer";
  const event = {
    uid: booking.id,
    title: `${booking.event_type} — ${name}`,
    date: booking.event_date,
    start: booking.start_time,
    hours: Number(booking.hours),
    location: booking.location,
    description: `Portfolio booking ${booking.reference}`,
  };

  return (
    <div className="text-center">
      <p className="eyebrow">Ref. {booking.reference}</p>
      <h1 className="mt-2 text-5xl">You&rsquo;re booked.</h1>
      <p className="mx-auto mt-3 max-w-md text-lg italic text-ink-soft">
        {booking.event_type} with {name} on {longDate(booking.event_date)}, {clock(booking.start_time)} for {hoursLabel(Number(booking.hours))}.
      </p>
      <p className="mt-2">Paid in full: {money(booking.amount_cents, { cents: true })}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={googleCalendarUrl(event)} target="_blank" rel="noreferrer" className="btn btn-outline">
          Add to Google Calendar
        </a>
        <a href={`/api/bookings/${booking.id}/ics`} className="btn btn-outline">
          Apple / Outlook (.ics)
        </a>
        <Link href={`/messages/${booking.thread_id}`} className="btn btn-primary">
          Message {name.split(" ")[0]}
        </Link>
      </div>
      <p className="mt-6 text-sm italic text-muted">A confirmation is on its way to your inbox.</p>
    </div>
  );
}
