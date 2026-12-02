"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/app/actions/account";
import { ImageField } from "@/components/image-field";
import { CITIES } from "@/lib/constants";

export function EditProfileForm({ name, city, avatar }: { name: string; city: string; avatar: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  return (
    <form action={action} className="space-y-5">
      <ImageField name="avatar_url" initial={avatar} label="Profile photo" fallbackName={name} />
      <label className="block">
        <span className="eyebrow label">Name</span>
        <input name="full_name" defaultValue={name} required className="field" />
      </label>
      <label className="block">
        <span className="eyebrow label">City</span>
        <select name="city" defaultValue={city} className="field">
          {[...new Set([city, ...CITIES])].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="mt-1 block text-sm italic text-muted">We show photographers near you first.</span>
      </label>
      {state?.error && <p className="text-rust">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
