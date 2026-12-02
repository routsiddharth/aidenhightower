"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, signUp, type FormState } from "@/app/actions/account";

export function AuthForm({ kind, next, defaultRole }: { kind: "login" | "signup"; next: string; defaultRole?: "client" | "photographer" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(kind === "login" ? signIn : signUp, undefined);
  const [role, setRole] = useState<"client" | "photographer">(defaultRole ?? "client");

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      {kind === "signup" && (
        <>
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
          <label className="block">
            <span className="eyebrow label">Full name</span>
            <input name="full_name" required autoComplete="name" className="field" />
          </label>
        </>
      )}
      <label className="block">
        <span className="eyebrow label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="block">
        <span className="eyebrow label">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={kind === "signup" ? 8 : undefined}
          autoComplete={kind === "login" ? "current-password" : "new-password"}
          className="field"
        />
      </label>
      {state?.error && <p className="text-rust" role="alert">{state.error}</p>}
      {state?.ok && <p className="italic" role="status">{state.ok}</p>}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "One moment…" : kind === "login" ? "Log in" : "Create account"}
      </button>
      <p className="text-center italic text-muted">
        {kind === "login" ? (
          <>
            New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">Create an account</Link>
          </>
        ) : (
          <>
            Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">Log in</Link>
          </>
        )}
      </p>
    </form>
  );
}
