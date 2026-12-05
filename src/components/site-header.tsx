"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SITE } from "@/lib/constants";

const linkCls = "whitespace-nowrap eyebrow !text-current hover:underline underline-offset-[6px]";

/**
 * Site header. On the home page it floats over the hero photograph in white and
 * turns solid once the photograph has scrolled away; everywhere else it is solid.
 */
export function SiteHeader({ children }: { children: ReactNode }) {
  const home = usePathname() === "/";
  const [pastHero, setPastHero] = useState(false);
  const overHero = home && !pastHero;

  useEffect(() => {
    if (!home) return;
    const update = () => {
      const hero = document.getElementById("hero");
      setPastHero(scrollY >= (hero?.offsetHeight ?? innerHeight) - 70);
    };
    const raf = requestAnimationFrame(update);
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [home]);

  return (
    <header
      className={`${home ? "fixed" : "sticky"} inset-x-0 top-0 z-40 transition-[background-color,color,padding] duration-300 ${
        overHero ? "py-5 text-white" : "border-b border-rule bg-paper py-3.5 text-ink"
      }`}
    >
      <HeaderBar>{children}</HeaderBar>
    </header>
  );
}

/** Static solid header, used while the client header hydrates. */
export function StaticHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky inset-x-0 top-0 z-40 border-b border-rule bg-paper py-3.5 text-ink">
      <HeaderBar>{children}</HeaderBar>
    </header>
  );
}

function HeaderBar({ children }: { children?: ReactNode }) {
  return (
    <div className="wide flex items-center justify-between gap-6">
      <Link href="/" className="whitespace-nowrap text-xl font-medium uppercase leading-none tracking-[0.14em] sm:text-2xl" aria-label={`${SITE.name} home`}>
        {SITE.name}
      </Link>
      <nav className="flex items-center gap-4 sm:gap-7" aria-label="Primary">
        <Link href="/photographers" className={`${linkCls} hidden sm:inline`}>
          Browse
        </Link>
        <Link href="/#how" className={`${linkCls} hidden md:inline`}>
          How it works
        </Link>
        {children}
      </nav>
    </div>
  );
}
