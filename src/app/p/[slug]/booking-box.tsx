"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { messagePhotographer, requestQuote } from "@/app/actions/threads";
import type { FormState } from "@/app/actions/account";

type Props = { photographerId: string; firstName: string; specialties: string[]; slug: string; signedIn: boolean; today: string };

export function BookingBox({ photographerId, firstName, specialties, slug, signedIn, today }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(requestQuote, undefined);

  if (!signedIn) {
    const next = encodeURIComponent(`/p/${slug}`);
    return (
      <div className="space-y-2">
        <Link href={`/login?next=${next}`} className="btn btn-primary w-full">
          Request a quote
        </Link>
        <Link href={`/login?next=${next}`} className="btn btn-outline w-full">
          Message {firstName}
        </Link>
        <p className="text-center text-sm italic text-muted">You won&rsquo;t be charged yet.</p>
      </div>
    );
  }

  return (
    <div>
        <div className="space-y-2">
          <button type="button" className="btn btn-primary w-full" onClick={() => dlg.current?.showModal()}>
            Request a quote
          </button>
          <form action={messagePhotographer}>
            <input type="hidden" name="photographer_id" value={photographerId} />
            <button className="btn btn-outline w-full">Message {firstName}</button>
          </form>
          <p className="text-center text-sm italic text-muted">You won&rsquo;t be charged yet.</p>
        </div>
      {/* A dialog, so opening the form doesn't stretch the headshot beside it */}
      <dialog ref={dlg} className="sheet" aria-labelledby="quoteH">
        <form action={action} className="space-y-3 p-7">
          <h2 id="quoteH" className="mb-4 text-2xl">
            Request a quote from {firstName}
          </h2>
          <input type="hidden" name="photographer_id" value={photographerId} />
          <label className="block">
            <span className="eyebrow label">Event type</span>
            <select name="event_type" className="field !py-1.5" defaultValue={specialties[0]}>
              {[...specialties, "Other"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="eyebrow label">Date</span>
            <input name="event_date" type="date" min={today} required className="field !py-1.5" />
          </label>
          <label className="block">
            <span className="eyebrow label">Location</span>
            <input name="location" required placeholder="Venue or neighborhood" className="field !py-1.5" />
          </label>
          <label className="block">
            <span className="eyebrow label">What do you need?</span>
            <textarea
              name="message"
              required
              rows={4}
              placeholder={`Hi ${firstName}, …`}
              className="field resize-y !py-1.5"
            />
          </label>
          {state?.error && <p className="text-sm text-rust" role="alert">{state.error}</p>}
          <button className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Sending…" : "Send request"}
          </button>
          <button type="button" onClick={() => dlg.current?.close()} className="w-full text-sm italic text-muted hover:text-ink">
            Cancel
          </button>
          <p className="text-center text-sm italic text-muted">
            {firstName} will reply with a quote. You won&rsquo;t be charged until you accept it.
          </p>
        </form>
      </dialog>
    </div>
  );
}
