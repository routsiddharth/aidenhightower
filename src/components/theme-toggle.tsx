"use client";

import { useLayoutEffect } from "react";

const KEY = "theme";

function saved() {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Light/dark switch. The whole page cross-fades; the half-filled circle turns over. */
export function ThemeToggle() {
  // The script in the root layout does this before first paint; React's dev remount clears it.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = saved();
  }, []);

  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
    };
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private browsing: the choice just won't be remembered.
    }
    if (document.startViewTransition) document.startViewTransition(apply);
    else apply();
  }

  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark mode" title="Light / dark" className="-m-2 p-2">
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] transition-transform duration-700 ease-out-soft dark:rotate-180" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M10 2a8 8 0 0 1 0 16Z" fill="currentColor" />
      </svg>
    </button>
  );
}
