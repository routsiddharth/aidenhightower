"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";
import { fulfillBooking } from "@/lib/bookings";
import { simulatedPaymentsAllowed, stripe, stripeEnabled } from "@/lib/stripe";
import { siteUrl } from "@/lib/email";
import { clock, hoursLabel, longDate } from "@/lib/format";

/** Loads the quote the client is about to pay, checking they're allowed to pay it. */
async function payableQuote(threadId: string) {
  const viewer = await requireViewer(`/checkout/${threadId}`);
  const admin = createAdminClient();
  const { data: thread } = await admin
    .from("threads")
    .select("*, photographer:photographer_profiles!threads_photographer_id_fkey(display_name, stripe_account_id, stripe_onboarded)")
    .eq("id", threadId)
    .single();
  if (!thread || thread.client_id !== viewer.id) redirect("/messages");
  if (thread.status === "booked" || thread.status === "closed") redirect(`/messages/${threadId}`);
  const { data: quote } = await admin
    .from("quotes")
    .select("*")
    .eq("thread_id", threadId)
    .eq("status", "sent")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!quote) redirect(`/messages/${threadId}`);
  return { viewer, thread, quote };
}

export async function startCheckout(form: FormData) {
  const threadId = z.guid().parse(form.get("thread_id"));
  const quoteId = z.guid().parse(form.get("quote_id"));
  const { viewer, thread, quote } = await payableQuote(threadId);
  // The quote changed while the page was open: show the new one before charging.
  if (quote.id !== quoteId) redirect(`/checkout/${threadId}?updated=1`);

  if (!stripeEnabled()) redirect(`/checkout/${threadId}`);
  const photographer = thread.photographer!;
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      customer_email: viewer.email || undefined,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: quote.amount_cents,
            product_data: {
              name: `${thread.event_type} with ${photographer.display_name}`,
              description: `${longDate(quote.event_date)}, ${clock(quote.start_time)} · ${hoursLabel(Number(quote.hours))}${thread.location ? ` · ${thread.location}` : ""}`,
            },
          },
        },
      ],
      metadata: { thread_id: thread.id, quote_id: quote.id },
      payment_intent_data: {
        transfer_group: thread.id,
        metadata: { thread_id: thread.id, quote_id: quote.id },
        description: `Portfolio booking — ${photographer.display_name}`,
      },
      custom_text: { submit: { message: "All bookings are final. Payments are non-refundable." } },
      success_url: siteUrl(`/checkout/success?session_id={CHECKOUT_SESSION_ID}`),
      cancel_url: siteUrl(`/checkout/${thread.id}`),
    },
    { idempotencyKey: `checkout-${quote.id}-${viewer.id}` },
  );
  redirect(session.url!);
}

/** Dev only: books without Stripe so the whole flow can be tried locally. */
export async function simulatePayment(form: FormData) {
  if (!simulatedPaymentsAllowed()) throw new Error("Simulated payments are disabled");
  const threadId = z.guid().parse(form.get("thread_id"));
  const quoteId = z.guid().parse(form.get("quote_id"));
  const { quote } = await payableQuote(threadId);
  if (quote.id !== quoteId) redirect(`/checkout/${threadId}?updated=1`);
  await fulfillBooking({ threadId, quoteId: quote.id, amountCents: quote.amount_cents });
  redirect(`/checkout/success?thread=${threadId}`);
}
