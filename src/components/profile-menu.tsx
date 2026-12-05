"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatar";
import { signOut, switchMode } from "@/app/actions/account";

type Props = {
  name: string;
  avatar: string | null;
  unread: number;
  mode: "client" | "photographer";
  hasPhotographer: boolean;
};

/** Top-right profile corner. Replaces the old three-link nav. */
export function ProfileMenu({ name, avatar, unread, mode, hasPhotographer }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "block w-full px-4 py-2.5 text-left hover:bg-paper";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative flex items-center gap-2"
      >
        <Avatar name={name} src={avatar} size={34} />
        <span className="hidden text-[0.72rem] uppercase tracking-[0.14em] sm:inline">Profile</span>
        {unread > 0 && (
          <span className="absolute -left-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rust px-1 text-[0.6rem] text-paper">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div role="menu" className="card absolute right-0 top-11 w-64 text-ink py-2 shadow-[0_8px_24px_-12px_rgba(28,26,23,.35)]">
          <div className="px-4 pb-2">
            <p className="truncate text-lg leading-tight">{name}</p>
            <p className="eyebrow mt-0.5">{mode === "photographer" ? "Photographer view" : "Client view"}</p>
          </div>
          <div className="rule my-1" />
          {mode === "client" && (
            <Link onClick={() => setOpen(false)} role="menuitem" href="/photographers" className={item}>
              Find a photographer
            </Link>
          )}
          <Link onClick={() => setOpen(false)} role="menuitem" href="/messages" className={`${item} flex justify-between`}>
            Messages {unread > 0 && <span className="text-rust">({unread})</span>}
          </Link>
          <Link onClick={() => setOpen(false)} role="menuitem" href="/profile" className={item}>
            {mode === "photographer" ? "Bookings & quotes" : "Your profile"}
          </Link>
          {mode === "photographer" && (
            <>
              <Link onClick={() => setOpen(false)} role="menuitem" href="/profile/portfolio" className={item}>
                Edit portfolio
              </Link>
              <Link onClick={() => setOpen(false)} role="menuitem" href="/profile/calendar" className={item}>
                Calendar
              </Link>
            </>
          )}
          <div className="rule my-1" />
          {hasPhotographer ? (
            <form action={switchMode}>
              <input type="hidden" name="mode" value={mode === "photographer" ? "client" : "photographer"} />
              <button role="menuitem" className={item}>
                Switch to {mode === "photographer" ? "client" : "photographer"} view
              </button>
            </form>
          ) : (
            <Link onClick={() => setOpen(false)} role="menuitem" href="/profile/photographer" className={item}>
              Become a photographer
            </Link>
          )}
          <form action={signOut}>
            <button role="menuitem" className={`${item} text-muted`}>
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
