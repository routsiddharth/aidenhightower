"use client";

import { useActionState, type FormEvent, startTransition } from "react";
import { sendContactMessage } from "@/app/actions/contact";
import type { FormState } from "@/app/actions/account";
import { CONTACT_ISSUES } from "@/lib/constants";

export function ContactForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendContactMessage, undefined);

  // Submitting by hand keeps what was typed if the server returns an error.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  }

  if (state?.ok) {
    return (
      <p className="border-y border-ink py-8 text-2xl" role="status">
        {state.ok}
      </p>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className="eyebrow label">Name</span>
          <input name="name" autoComplete="name" required minLength={2} maxLength={80} className="field" />
        </label>
        <label className="block">
          <span className="eyebrow label">Email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={200} className="field" />
        </label>
      </div>
      <fieldset>
        <legend className="eyebrow label">Issue</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {CONTACT_ISSUES.map((issue) => (
            <label
              key={issue}
              className="flex cursor-pointer items-center gap-3 border border-rule bg-sheet px-3 py-2.5 transition-colors hover:border-ink has-checked:border-ink"
            >
              <input type="radio" name="issue" value={issue} required className="h-4 w-4 accent-ink" />
              {issue}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="eyebrow label">Message</span>
        <textarea name="message" required minLength={10} maxLength={4000} rows={6} className="field resize-y" />
      </label>
      <div hidden>
        <input name="website" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
      </div>
      {state?.error && (
        <p className="text-rust" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Submit"}
      </button>
    </form>
  );
}
