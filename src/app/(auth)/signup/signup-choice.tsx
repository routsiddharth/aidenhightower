"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleButton } from "../google-button";

type Role = "client" | "photographer";

export function SignupChoice({ next, defaultRole }: { next: string; defaultRole: Role }) {
  const [role, setRole] = useState<Role>(defaultRole);

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="eyebrow label">I&rsquo;m here to</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["client", "photographer"] as const).map((r) => (
            <label key={r} className={`card cursor-pointer px-4 py-3 text-center ${role === r ? "!border-ink" : ""}`}>
              <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              <span className="block text-lg">{r === "client" ? "Book a photographer" : "Get booked"}</span>
              <span className="text-sm italic text-muted">{r === "client" ? "Find and hire" : "Show your work"}</span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm italic text-muted">One account works for both — you can switch any time.</p>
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
