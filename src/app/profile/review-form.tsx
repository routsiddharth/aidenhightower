"use client";

import { useActionState, useState } from "react";
import { leaveReview } from "@/app/actions/photographer";
import type { FormState } from "@/app/actions/account";

export function ReviewForm({ bookingId, firstName }: { bookingId: string; firstName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, action, pending] = useActionState<FormState, FormData>(leaveReview, undefined);

  if (state?.ok) return <p className="text-sm italic text-muted">{state.ok}</p>;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline !px-3 !py-1.5">
        Leave a review
      </button>
    );
  return (
    <form action={action} className="mt-3 w-full space-y-2">
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className={n <= rating ? "text-ink" : "text-rule hover:text-muted"}
          >
            ★
          </button>
        ))}
      </div>
      <textarea name="body" rows={3} placeholder={`How was working with ${firstName}?`} className="field resize-y !py-1.5" />
      {state?.error && <p className="text-sm text-rust">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary !py-2" disabled={pending || !rating}>
          {pending ? "Posting…" : "Post review"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm italic text-muted">
          Cancel
        </button>
      </div>
    </form>
  );
}
