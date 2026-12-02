"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireViewer } from "@/lib/viewer";
import { stripe, stripeEnabled } from "@/lib/stripe";
import { siteUrl } from "@/lib/email";

/** Sends the photographer to Stripe-hosted onboarding (ID + bank details live at Stripe, not here). */
export async function startPayoutSetup() {
  const viewer = await requireViewer("/profile/payouts");
  if (!viewer.photographer) redirect("/profile/photographer");
  if (!stripeEnabled()) redirect("/profile/payouts");

  const admin = createAdminClient();
  let accountId = viewer.photographer.stripe_account_id;
  if (!accountId) {
    const account = await stripe().accounts.create(
      {
        country: "US",
        email: viewer.email || undefined,
        controller: {
          fees: { payer: "application" },
          losses: { payments: "application" },
          stripe_dashboard: { type: "express" },
        },
        capabilities: { transfers: { requested: true } },
        business_profile: { product_description: "Photography services booked through Portfolio" },
        metadata: { user_id: viewer.id },
      },
      { idempotencyKey: `connect-account-${viewer.id}` },
    );
    accountId = account.id;
    await admin.from("photographer_profiles").update({ stripe_account_id: accountId }).eq("id", viewer.id);
  }

  const link = await stripe().accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: siteUrl("/profile/payouts?refresh=1"),
    return_url: siteUrl("/profile/payouts?return=1"),
  });
  redirect(link.url);
}

/** Re-reads the account from Stripe and records whether payouts are ready. */
export async function syncPayoutStatus(userId: string) {
  const admin = createAdminClient();
  const { data: p } = await admin.from("photographer_profiles").select("stripe_account_id").eq("id", userId).single();
  if (!p?.stripe_account_id || !stripeEnabled()) return false;
  const account = await stripe().accounts.retrieve(p.stripe_account_id);
  const ready = Boolean(account.details_submitted && account.payouts_enabled && account.capabilities?.transfers === "active");
  await admin.from("photographer_profiles").update({ stripe_onboarded: ready }).eq("id", userId);
  return ready;
}

export async function openStripeDashboard() {
  const viewer = await requireViewer("/profile/payouts");
  const accountId = viewer.photographer?.stripe_account_id;
  if (!accountId || !stripeEnabled()) redirect("/profile/payouts");
  const login = await stripe().accounts.createLoginLink(accountId);
  redirect(login.url);
}
