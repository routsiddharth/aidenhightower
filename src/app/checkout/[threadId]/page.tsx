import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";
import { simulatedPaymentsAllowed, stripeEnabled } from "@/lib/stripe";
import { clock, hoursLabel, longDate, money } from "@/lib/format";
import { startCheckout, simulatePayment } from "@/app/actions/checkout";

export const metadata: Metadata = { title: "Confirm & pay" };

export default function CheckoutRoute({ params, searchParams }: PageProps<"/checkout/[threadId]">) {
  return (
    <div className="page max-w-2xl pt-8">
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        {Promise.all([params, searchParams]).then(([{ threadId }, sp]) => (
          <Checkout threadId={threadId} updated={sp.updated === "1"} />
        ))}
      </Suspense>
    </div>
  );
}

async function Checkout({ threadId, updated }: { threadId: string; updated: boolean }) {
  if (!/^[0-9a-f-]{36}$/.test(threadId)) notFound();
  const viewer = await requireViewer(`/checkout/${threadId}`);
  const supabase = await createClient();
  const { data: thread } = await supabase
    .from("threads")
    .select("*, photographer:photographer_profiles!threads_photographer_id_fkey(display_name, portrait_url, slug)")
    .eq("id", threadId)
    .maybeSingle();
  if (!thread || thread.client_id !== viewer.id) notFound();
  if (thread.status === "booked" || thread.status === "closed") redirect(`/messages/${threadId}`);

  const { data: quote } = await supabase
    .from("quotes")
    .select("*")
    .eq("thread_id", threadId)
    .eq("status", "sent")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!quote) redirect(`/messages/${threadId}`);

  const p = thread.photographer!;
  const canPay = stripeEnabled() || simulatedPaymentsAllowed();

  return (
    <>
      <Link href={`/messages/${threadId}`} className="eyebrow hover:text-ink">
        ← Back to conversation
      </Link>
      <h1 className="mt-3 text-4xl">Confirm &amp; pay</h1>
      {updated && (
        <p className="mt-3 border border-rust px-4 py-2 text-rust" role="status">
          {p.display_name.split(" ")[0]} updated the quote. Please review the new details below.
        </p>
      )}

      <div className="card mt-6">
        <div className="flex items-center gap-4 border-b border-rule p-5">
          {p.portrait_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.portrait_url} alt="" className="h-16 w-14 border border-rule object-cover" />
          )}
          <div>
            <p className="eyebrow">{thread.event_type}</p>
            <p className="text-2xl leading-tight">{p.display_name}</p>
            <Link href={`/p/${p.slug}`} className="text-sm italic text-muted underline-offset-4 hover:underline">
              View profile
            </Link>
          </div>
        </div>
        <dl className="px-5 py-2">
          <Line label="Date" value={longDate(quote.event_date)} />
          <Line label="Time" value={`${clock(quote.start_time)} · ${hoursLabel(Number(quote.hours))}`} />
          {thread.location && <Line label="Location" value={thread.location} />}
          {quote.notes && <Line label="Included" value={quote.notes} />}
        </dl>
        <div className="flex items-baseline justify-between border-t-[3px] border-double border-ink px-5 py-4">
          <span className="eyebrow !text-ink">Total, paid today</span>
          <span className="text-3xl">{money(quote.amount_cents, { cents: true })}</span>
        </div>
      </div>

      <p className="mt-4 text-sm italic text-muted">
        You&rsquo;ll pay the full amount now. All bookings are final and payments are non-refundable. {p.display_name.split(" ")[0]} is paid
        after your shoot.
      </p>

      <div className="mt-6 space-y-3">
        {stripeEnabled() ? (
          <form action={startCheckout}>
            <input type="hidden" name="thread_id" value={threadId} />
            <input type="hidden" name="quote_id" value={quote.id} />
            <button className="btn btn-primary w-full !py-3.5">Pay {money(quote.amount_cents, { cents: true })} securely</button>
            <p className="mt-2 text-center text-xs text-muted">Card payment handled by Stripe. We never see your card number.</p>
          </form>
        ) : simulatedPaymentsAllowed() ? (
          <form action={simulatePayment} className="border border-dashed border-rust p-4">
            <input type="hidden" name="thread_id" value={threadId} />
            <input type="hidden" name="quote_id" value={quote.id} />
            <p className="mb-3 text-sm text-rust">
              Development mode: Stripe keys aren&rsquo;t set, so this button books without charging a card. It is disabled in production.
            </p>
            <button className="btn btn-primary w-full !py-3.5">Simulate payment of {money(quote.amount_cents, { cents: true })}</button>
          </form>
        ) : null}
        {!canPay && <p className="text-rust">Payments aren&rsquo;t configured yet. Please try again later.</p>}
      </div>
    </>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-b border-rule-soft py-2.5 last:border-0">
      <dt className="eyebrow self-center">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
