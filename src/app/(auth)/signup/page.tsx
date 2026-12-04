import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleButton } from "../google-button";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="page max-w-md py-16">
      <p className="eyebrow">Join</p>
      <h1 className="mb-8 mt-1 text-4xl">Create your account</h1>
      <Suspense fallback={null}>
        {searchParams.then((sp) => {
          const next = typeof sp.next === "string" ? sp.next : "/";
          return (
            <div className="space-y-5">
              <GoogleButton next={next} />
              <p className="text-center italic text-muted">
                Already have an account?{" "}
                <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
                  Log in
                </Link>
              </p>
            </div>
          );
        })}
      </Suspense>
    </div>
  );
}
