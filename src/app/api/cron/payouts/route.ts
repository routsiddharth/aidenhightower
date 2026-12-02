import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { payoutCents } from "@/lib/bookings";
import { sendEmail, siteUrl } from "@/lib/email";
import { todayISO } from "@/lib/format";

/**
 * Daily job (Vercel Cron). 1) Marks yesterday's shoots completed, which unlocks reviews.
 * 2) Pays photographers for shoots that ended at least a day ago.
 */
export async function GET(request: NextRequest) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  const today = todayISO();
  const summary = { completed: 0, paidOut: 0, failed: [] as string[] };

  // 1. Event date has passed -> completed.
  const { data: done } = await admin
    .from("bookings")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("status", "paid")
    .lt("event_date", today)
    .select("id, thread_id, client_id, event_type, photographer:photographer_profiles!bookings_photographer_id_fkey(display_name, slug)");
  for (const b of done ?? []) {
    summary.completed++;
    await admin.from("threads").update({ status: "closed" }).eq("id", b.thread_id);
    const { data } = await admin.auth.admin.getUserById(b.client_id);
    if (data.user?.email)
      await sendEmail({
        to: data.user.email,
        subject: `How was your shoot with ${b.photographer?.display_name}?`,
        heading: "Leave a review",
        lines: [`Your ${b.event_type.toLowerCase()} booking is complete. A few words help other clients find great photographers.`],
        cta: { label: "Write a review", url: siteUrl("/profile#past") },
      });
  }

  // 2. Hold payouts until at least one full day after the shoot.
  const cutoff = new Date(Date.now() - 86400000);
  const cutoffISO = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, "0")}-${String(cutoff.getDate()).padStart(2, "0")}`;
  const { data: due } = await admin
    .from("bookings")
    .select("*, photographer:photographer_profiles!bookings_photographer_id_fkey(stripe_account_id)")
    .eq("status", "completed")
    .lt("event_date", cutoffISO)
    .is("stripe_transfer_id", null)
    .limit(100);

  for (const b of due ?? []) {
    try {
      let transferId: string | null = null;
      if (stripeEnabled()) {
        const destination = b.photographer?.stripe_account_id;
        if (!destination || !b.stripe_charge_id) throw new Error("missing connected account or charge");
        const transfer = await stripe().transfers.create(
          {
            amount: payoutCents(b),
            currency: "usd",
            destination,
            source_transaction: b.stripe_charge_id,
            transfer_group: b.thread_id,
            metadata: { booking_id: b.id, reference: b.reference },
          },
          { idempotencyKey: `payout-${b.id}` },
        );
        transferId = transfer.id;
      }
      await admin
        .from("bookings")
        .update({ status: "paid_out", paid_out_at: new Date().toISOString(), stripe_transfer_id: transferId })
        .eq("id", b.id);
      summary.paidOut++;
    } catch (err) {
      console.error(`[payouts] booking ${b.id}`, err);
      summary.failed.push(b.reference);
    }
  }
  return NextResponse.json(summary);
}
