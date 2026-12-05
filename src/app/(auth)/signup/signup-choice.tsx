"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleButton } from "../google-button";

type Role = "client" | "photographer";

const ROLES: { value: Role; title: string; body: string }[] = [
  { value: "client", title: "Find a photographer", body: "Browse portfolios, get a custom quote and book a shoot." },
  { value: "photographer", title: "Get booked for shoots", body: "Show your work, answer inquiries and get paid after each shoot." },
];

/** "What brings you here?" — both choices create the same account; photographers go on to set up their page. */
export function SignupChoice({ next, defaultRole }: { next: string; defaultRole: Role }) {
  const [role, setRole] = useState<Role>(defaultRole);

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-4 text-[22px]">What brings you to Portfolio?</legend>
        <div className="grid gap-3">
          {ROLES.map((r) => (
            <label
              key={r.value}
              className={`grid cursor-pointer grid-cols-[22px_1fr] items-start gap-4 border px-5 py-5 transition-colors ${
                role === r.value ? "border-ink bg-sheet shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-rule hover:border-ink"
              }`}
            >
              <input
                type="radio"
                name="role"
                value={r.value}
                checked={role === r.value}
                onChange={() => setRole(r.value)}
                className="mt-1.5 h-5 w-5 accent-ink"
              />
              <span>
                <span className="block text-[23px] leading-tight">{r.title}</span>
                <span className="mt-1 block text-lg text-muted">{r.body}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 italic text-muted">One account works for both — you can switch any time.</p>
      </fieldset>
      <GoogleButton next={role === "photographer" ? "/profile/photographer" : next} />
      <p className="text-center italic text-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
          Log in
        </Link>
      </p>
    </div>
  );
}
