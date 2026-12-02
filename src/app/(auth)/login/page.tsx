import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="page max-w-md py-16">
      <p className="eyebrow">Welcome back</p>
      <h1 className="mb-8 mt-1 text-4xl">Log in</h1>
      <Suspense fallback={null}>
        {searchParams.then((sp) => (
          <AuthForm kind="login" next={typeof sp.next === "string" ? sp.next : "/"} />
        ))}
      </Suspense>
    </div>
  );
}
