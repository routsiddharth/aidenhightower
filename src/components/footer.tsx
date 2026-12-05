import Link from "next/link";
import { SITE, SPECIALTIES } from "@/lib/constants";

const col = "flex flex-col gap-2 text-lg";
const head = "eyebrow !text-onink mb-2";

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="wide grid gap-10 pb-10 pt-20 md:grid-cols-[1.4fr_1fr]">
        <p className="text-[clamp(2.4rem,4.6vw,4.5rem)] leading-[1.02] tracking-tight">
          Working photographers,
          <br />
          <em>booked by the hour.</em>
        </p>
        <div className="self-end md:justify-self-end">
          <Link href="/photographers" className="btn border-paper bg-paper text-ink hover:bg-onink">
            Browse photographers <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      <div className="wide grid grid-cols-2 gap-8 border-t border-white/20 py-12 md:grid-cols-4">
        <div className="col-span-2 md:col-span-1">
          <p className={head}>{SITE.name}</p>
          <p className="max-w-[32ch] text-lg text-onink">
            A marketplace for New York&rsquo;s working photographers — weddings, events, headshots, graduations, sports and portraits.
          </p>
        </div>
        <div className={col}>
          <p className={head}>Clients</p>
          <Link href="/photographers" className="hover:underline underline-offset-4">Browse</Link>
          <Link href="/#how" className="hover:underline underline-offset-4">How it works</Link>
          <Link href="/signup" className="hover:underline underline-offset-4">Sign up</Link>
        </div>
        <div className={col}>
          <p className={head}>Photographers</p>
          <Link href="/signup?as=photographer" className="hover:underline underline-offset-4">Get booked for shoots</Link>
          <Link href="/login" className="hover:underline underline-offset-4">Log in</Link>
          <a href={`mailto:${SITE.contactEmail}`} className="hover:underline underline-offset-4">Contact us</a>
        </div>
        <div className={col}>
          <p className={head}>Specialties</p>
          {SPECIALTIES.map((s) => (
            <Link key={s} href={`/photographers?type=${s}`} className="hover:underline underline-offset-4">
              {s}
            </Link>
          ))}
        </div>
      </div>
      <div className="wide flex justify-between border-t border-white/20 py-5">
        <span className="eyebrow !text-onink">
          {SITE.name} — {SITE.place}
        </span>
        <span className="eyebrow !text-onink">Est. {SITE.established}</span>
      </div>
    </footer>
  );
}
