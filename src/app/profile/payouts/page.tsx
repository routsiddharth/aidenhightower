import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireViewer } from "@/lib/viewer";
import { stripeEnabled } from "@/lib/stripe";
import { openStripeDashboard, startPayoutSetup, syncPayoutStatus } from "@/app/actions/payouts";

export const metadata: Metadata = { title: "Payouts" };

export default function PayoutsPage({ searchParams }: PageProps<"/profile/payouts">) {
  return (
    <div className="page max-w-xl pt-8">
      <Link href="/profile" className="eyebrow hover:text-ink">
        ← Profile
      </Link>
      <h1 className="mt-2 text-4xl">Get paid</h1>
      <Suspense fallback={null}>{searchParams.then((sp) => <Content returned={sp.return === "1"} />)}</Suspense>
    </div>
  );
}

async function Content({ returned }: { returned: boolean }) {
  const viewer = await requireViewer("/profile/payouts");
  if (!viewer.photographer) redirect("/profile/photographer");
  if (!stripeEnabled()) {
    return (
      <p className="mt-4 italic text-muted">
        Payments run in development mode (no Stripe keys), so payouts are simulated. Add STRIPE_SECRET_KEY to turn on real payouts.
      </p>
    );
  }
  const ready = returned ? await syncPayoutStatus(viewer.id) : viewer.photographer.stripe_onboarded;
  return (
    <div className="mt-4 space-y-4">
      <p className="leading-relaxed">
        Clients pay the full quote when they book. We hold it until the shoot is done, then send your share to your bank the next day. Stripe
        handles your ID check and bank details — we never see them.
      </p>
      {ready ? (
        <>
          <p className="border border-ink px-4 py-3">Payouts are set up. You can send quotes.</p>
          <form action={openStripeDashboard}>
            <button className="btn btn-outline">Open Stripe dashboard</button>
          </form>
        </>
      ) : (
        <>
          {returned && <p className="text-rust">Stripe still needs a few details. Pick up where you left off below.</p>}
          <form action={startPayoutSetup}>
            <button className="btn btn-primary">{viewer.photographer.stripe_account_id ? "Continue setup with Stripe" : "Set up payouts with Stripe"}</button>
          </form>
        </>
      )}
    </div>
  );
}
