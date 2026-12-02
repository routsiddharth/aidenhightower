import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";
import { SPECIALTIES } from "@/lib/constants";
import { PortfolioEditor } from "./editor";

export const metadata: Metadata = { title: "Edit portfolio" };

export default function PortfolioPage({ searchParams }: PageProps<"/profile/portfolio">) {
  return (
    <div className="page pt-8">
      <Suspense fallback={<div className="card h-64 animate-pulse" />}>{searchParams.then((sp) => <Content welcome={sp.welcome === "1"} />)}</Suspense>
    </div>
  );
}

async function Content({ welcome }: { welcome: boolean }) {
  const viewer = await requireViewer("/profile/portfolio");
  if (!viewer.photographer) redirect("/profile/photographer");
  const supabase = await createClient();
  const { data: items } = await supabase.from("portfolio_items").select("*").eq("photographer_id", viewer.id).order("position");
  const p = viewer.photographer;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/profile" className="eyebrow hover:text-ink">
            ← Profile
          </Link>
          <h1 className="mt-2 text-4xl">Your portfolio</h1>
          <p className="italic text-muted">
            {welcome ? "Your page is set up — now add your best work." : "Drag and drop to arrange. Captions save as you type."}
          </p>
        </div>
        {p.published && (
          <Link href={`/p/${p.slug}`} className="btn btn-outline">
            View page
          </Link>
        )}
      </div>
      <div className="mt-6">
        <PortfolioEditor initial={items ?? []} specialties={p.specialties.length ? p.specialties : [...SPECIALTIES]} />
      </div>
    </>
  );
}
