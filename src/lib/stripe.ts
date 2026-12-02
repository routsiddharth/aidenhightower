import "server-only";
import Stripe from "stripe";

export function stripeEnabled() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

let client: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY);
  return client;
}

/** Dev-only shortcut so the whole flow can be clicked through without Stripe keys. */
export function simulatedPaymentsAllowed() {
  return !stripeEnabled() && process.env.NODE_ENV !== "production";
}

export function platformFeeCents(amountCents: number) {
  const pct = Number(process.env.PLATFORM_FEE_PERCENT ?? "10");
  const safe = Number.isFinite(pct) ? Math.min(Math.max(pct, 0), 100) : 10;
  return Math.round((amountCents * safe) / 100);
}
