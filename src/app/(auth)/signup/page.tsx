import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="page max-w-md py-16">
      <p className="eyebrow">Join</p>
      <h1 className="mb-8 mt-1 text-4xl">Create your account</h1>
      <Suspense fallback={null}>
        {searchParams.then((sp) => (
          <AuthForm
            kind="signup"
            next={typeof sp.next === "string" ? sp.next : "/"}
            defaultRole={sp.as === "photographer" ? "photographer" : "client"}
          />
        ))}
      </Suspense>
    </div>
  );
}
