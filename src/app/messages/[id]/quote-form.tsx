"use client";

import { useActionState, useEffect } from "react";
import { sendQuote } from "@/app/actions/threads";
import type { FormState } from "@/app/actions/account";

type Defaults = { event_date: string; amount_cents?: number; hours?: number; start_time?: string; notes?: string };

export function QuoteForm({ threadId, defaults, today, onSent }: { threadId: string; defaults: Defaults; today: string; onSent: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendQuote, undefined);
  useEffect(() => {
    if (state?.ok) onSent();
  }, [state, onSent]);

  return (
    <form action={action} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <input type="hidden" name="thread_id" value={threadId} />
      <label className="col-span-1">
        <span className="eyebrow label">Price (USD)</span>
        <input
          name="amount"
          type="number"
          min={25}
          step={5}
          required
          defaultValue={defaults.amount_cents ? defaults.amount_cents / 100 : undefined}
          placeholder="540"
          className="field !py-1.5"
        />
      </label>
      <label>
        <span className="eyebrow label">Hours</span>
        <input name="hours" type="number" min={0.5} max={24} step={0.5} required defaultValue={defaults.hours ?? 2} className="field !py-1.5" />
      </label>
      <label>
        <span className="eyebrow label">Date</span>
        <input name="event_date" type="date" min={today} required defaultValue={defaults.event_date} className="field !py-1.5" />
      </label>
      <label>
        <span className="eyebrow label">Start</span>
        <input name="start_time" type="time" required defaultValue={defaults.start_time?.slice(0, 5) ?? "10:00"} className="field !py-1.5" />
      </label>
      <label className="col-span-2 sm:col-span-3">
        <span className="eyebrow label">What&rsquo;s included</span>
        <input name="notes" defaultValue={defaults.notes} placeholder="e.g. Full gallery within a week, 200+ edited images" className="field !py-1.5" />
      </label>
      <div className="col-span-2 flex items-end sm:col-span-1">
        <button className="btn btn-primary w-full !py-2" disabled={pending}>
          {pending ? "Sending…" : "Send quote"}
        </button>
      </div>
      {state?.error && (
        <p className="col-span-full text-sm text-rust" role="alert">
          {state.error}
        </p>
      )}
      <p className="col-span-full text-sm italic text-muted">You set the price. The client pays it in full when they accept; you&rsquo;re paid out the day after the shoot.</p>
    </form>
  );
}
