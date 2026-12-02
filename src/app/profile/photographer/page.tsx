import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireViewer } from "@/lib/viewer";
import { PhotographerForm } from "./form";

export const metadata: Metadata = { title: "Your photographer page" };

export default function PhotographerSettingsPage() {
  return (
    <div className="page max-w-2xl pt-8">
      <Suspense fallback={null}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const viewer = await requireViewer("/profile/photographer");
  const host = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");
  return (
    <>
      <Link href="/profile" className="eyebrow hover:text-ink">
        ← Profile
      </Link>
      <h1 className="mt-2 text-4xl">{viewer.photographer ? "Edit your photographer page" : "Get booked on Portfolio"}</h1>
      <p className="mb-8 mt-1 italic text-muted">
        {viewer.photographer
          ? "Changes show up on your public page right away."
          : "Same login, second hat. You can switch between client and photographer view any time."}
      </p>
      <PhotographerForm existing={viewer.photographer} defaultName={viewer.profile.full_name} siteHost={host} />
    </>
  );
}
