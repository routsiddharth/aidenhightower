import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleButton } from "../google-button";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="page max-w-md py-16">
      <p className="eyebrow">Welcome back</p>
      <h1 className="mb-8 mt-1 text-4xl">Log in</h1>
      <Suspense fallback={null}>
        {searchParams.then((sp) => {
          const next = typeof sp.next === "string" ? sp.next : "/";
          return (
            <div className="space-y-5">
              {sp.error === "google" && (
                <p className="text-rust" role="alert">Google sign-in didn&rsquo;t go through. Please try again.</p>
              )}
              <GoogleButton next={next} />
              <p className="text-center italic text-muted">
                New here?{" "}
                <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
                  Create an account
                </Link>
              </p>
            </div>
          );
        })}
      </Suspense>
    </div>
  );
}
