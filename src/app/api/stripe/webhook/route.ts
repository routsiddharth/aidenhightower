import type Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { stripe } from "@/lib/stripe";
import { fulfillBooking } from "@/lib/bookings";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      const { thread_id, quote_id } = session.metadata ?? {};
      if (session.payment_status !== "paid" || !thread_id || !quote_id) break;
      const pi = session.payment_intent
        ? await stripe().paymentIntents.retrieve(typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent.id)
        : null;
      await fulfillBooking({
        threadId: thread_id,
        quoteId: quote_id,
        amountCents: session.amount_total ?? 0,
        checkoutSessionId: session.id,
        paymentIntentId: pi?.id,
        chargeId: typeof pi?.latest_charge === "string" ? pi.latest_charge : pi?.latest_charge?.id,
      });
      break;
    }
    case "account.updated": {
      const account = event.data.object;
      const ready = Boolean(account.details_submitted && account.payouts_enabled && account.capabilities?.transfers === "active");
      await createAdminClient().from("photographer_profiles").update({ stripe_onboarded: ready }).eq("stripe_account_id", account.id);
      break;
    }
  }
  return NextResponse.json({ received: true });
}
