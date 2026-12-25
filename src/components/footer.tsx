import Link from "next/link";
import { SITE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="wide mt-20">
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-1 border-t border-ink py-4 text-center">
        <span className="eyebrow">
          {SITE.place} — Est. {SITE.established}
        </span>
        <span className="italic text-muted">{SITE.motto}.</span>
        <Link href="/contact" className="eyebrow !text-ink hover:underline underline-offset-4">
          Contact us
        </Link>
      </div>
    </footer>
  );
}
