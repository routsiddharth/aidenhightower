import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "./logo";
import { AccountCorner } from "./account-corner";
import { SITE } from "@/lib/constants";

/** Masthead. Spans the full width and stays pinned while the page scrolls. */
export function Banner() {
  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-double border-ink bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="flex items-center justify-between gap-4 px-5 pt-3 sm:px-8">
        <p className="eyebrow">
          {SITE.place} — Est. {SITE.established}
        </p>
        <div className="flex items-center gap-6">
          <p className="hidden text-sm italic text-ink-soft md:block">{SITE.motto}</p>
          <Suspense fallback={<div className="h-9 w-24" />}>
            <AccountCorner />
          </Suspense>
        </div>
      </div>
      <div className="flex justify-center pb-3 pt-1">
        <Link href="/" className="flex items-center gap-3 text-ink" aria-label={`${SITE.name} home`}>
          <LogoMark className="h-8 w-8 sm:h-9 sm:w-9" />
          <span className="text-[2.1rem] leading-none tracking-tight sm:text-[2.6rem]">{SITE.name}</span>
        </Link>
      </div>
    </header>
  );
}
