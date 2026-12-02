import Link from "next/link";
import { LogoMark } from "./logo";
import { SITE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-24 border-t-[3px] border-double border-ink bg-paper">
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark className="h-7 w-7" />
          <span className="text-2xl">{SITE.name}</span>
        </Link>
        <p className="eyebrow">
          {SITE.place} — Est. {SITE.established}
        </p>
        <p className="italic text-ink-soft">{SITE.motto}.</p>
        <a href={`mailto:${SITE.contactEmail}`} className="eyebrow underline-offset-4 hover:text-ink hover:underline">
          Contact us
        </a>
      </div>
    </footer>
  );
}
