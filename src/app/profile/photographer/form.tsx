"use client";

import { useActionState, useState } from "react";
import { savePhotographerProfile } from "@/app/actions/photographer";
import type { FormState } from "@/app/actions/account";
import { ImageField } from "@/components/image-field";
import { CITIES, SPECIALTIES } from "@/lib/constants";
import { slugify } from "@/lib/format";
import type { PhotographerProfile } from "@/lib/viewer";

export function PhotographerForm({ existing, defaultName, siteHost }: { existing: PhotographerProfile | null; defaultName: string; siteHost: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePhotographerProfile, undefined);
  const [name, setName] = useState(existing?.display_name ?? defaultName);
  const [slug, setSlug] = useState(existing?.slug ?? slugify(defaultName));
  const [slugTouched, setSlugTouched] = useState(Boolean(existing));

  return (
    <form action={action} className="space-y-6">
      <ImageField name="portrait_url" initial={existing?.portrait_url ?? null} label="Portrait" fallbackName={name || "?"} />

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="eyebrow label">Name on your page</span>
          <input
            name="display_name"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className="field"
          />
        </label>
        <label className="block">
          <span className="eyebrow label">Page address</span>
          <div className="flex items-center border border-rule bg-sheet focus-within:border-ink">
            <span className="pl-3 text-sm text-muted">{siteHost}/p/</span>
            <input
              name="slug"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              className="min-w-0 flex-1 bg-transparent px-1 py-2.5 outline-none"
            />
          </div>
        </label>
      </div>

      <fieldset>
        <legend className="eyebrow label">What you shoot</legend>
        <div className="flex flex-wrap gap-2">
          {SPECIALTIES.map((s) => (
            <label key={s} className="chip cursor-pointer has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper">
              <input type="checkbox" name="specialties" value={s} defaultChecked={existing?.specialties.includes(s)} className="sr-only" />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-3">
        <label className="block">
          <span className="eyebrow label">Starting rate ($/hr)</span>
          <input
            name="starting_rate"
            type="number"
            min={10}
            step={5}
            required
            defaultValue={existing ? existing.starting_rate_cents / 100 : undefined}
            className="field"
          />
          <span className="mt-1 block text-sm italic text-muted">Shown as &ldquo;from $X/hr&rdquo;. You quote each job.</span>
        </label>
        <label className="block">
          <span className="eyebrow label">Years in practice</span>
          <input name="years_experience" type="number" min={0} max={70} required defaultValue={existing?.years_experience ?? 1} className="field" />
        </label>
        <label className="block">
          <span className="eyebrow label">You usually reply</span>
          <select name="reply_time" defaultValue={existing?.reply_time ?? "Within a day"} className="field">
            {["Within an hour", "Within 2 hours", "Within 4 hours", "Within a day", "Within 2 days"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="eyebrow label">City</span>
        <select name="city" defaultValue={existing?.city ?? "New York"} className="field sm:w-1/2">
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="eyebrow label">About</span>
        <textarea
          name="bio"
          rows={5}
          required
          defaultValue={existing?.bio}
          placeholder="How you work, what clients can expect, what you love to shoot."
          className="field resize-y"
        />
      </label>

      <label className="flex items-center gap-3">
        <input type="checkbox" name="published" defaultChecked={existing?.published ?? false} className="h-4 w-4 accent-[#1c1a17]" />
        <span>
          Publish my page <span className="italic text-muted">— clients can find and book you</span>
        </span>
      </label>

      {state?.error && <p className="text-rust" role="alert">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Saving…" : existing ? "Save changes" : "Create my page"}
      </button>
    </form>
  );
}
