"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SITE } from "@/lib/constants";
import { ThemeToggle } from "./theme-toggle";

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
      setPastHero(scrollY >= (hero?.offsetHeight ?? innerHeight) - 48);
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
      className={`${home ? "fixed" : "sticky"} inset-x-0 top-0 z-40 transition-[background-color,color] duration-300 ${
        overHero ? "text-white" : "bg-paper text-ink shadow-[inset_0_-1px_0_var(--color-rule)]"
      }`}
    >
      <HeaderBar>{children}</HeaderBar>
    </header>
  );
}

/** Static solid header, used while the client header hydrates. */
export function StaticHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky inset-x-0 top-0 z-40 bg-paper text-ink shadow-[inset_0_-1px_0_var(--color-rule)]">
      <HeaderBar>{children}</HeaderBar>
    </header>
  );
}

function HeaderBar({ children }: { children?: ReactNode }) {
  return (
    <div className="wide flex h-12 items-center justify-between gap-3 sm:gap-6">
      <Link href="/" className="whitespace-nowrap text-xl max-[360px]:text-base font-medium uppercase leading-none tracking-[0.14em]" aria-label={`${SITE.name} home`}>
        {SITE.name}
      </Link>
      <div className="flex items-center gap-4 max-[360px]:gap-2.5 sm:gap-7">
        <ThemeToggle />
        <nav className="flex items-center gap-4 max-[360px]:gap-2.5 sm:gap-7" aria-label="Account">
          {children}
        </nav>
      </div>
    </div>
  );
}
