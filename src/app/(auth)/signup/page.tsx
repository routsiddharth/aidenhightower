import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupChoice } from "./signup-choice";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="page max-w-xl py-16">
      <p className="eyebrow">Join</p>
      <h1 className="mb-8 mt-1 text-5xl tracking-tight">Sign up</h1>
      <Suspense fallback={null}>
        {searchParams.then((sp) => (
          <SignupChoice
            next={typeof sp.next === "string" ? sp.next : "/"}
            defaultRole={sp.as === "photographer" ? "photographer" : "client"}
          />
        ))}
      </Suspense>
    </div>
  );
}
