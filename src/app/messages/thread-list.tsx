"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { messageTime } from "@/lib/format";
import { threadSubject } from "@/lib/threads";
import type { ThreadSummary } from "./data";

export function ThreadList({ threads, viewerId, mode }: { threads: ThreadSummary[]; viewerId: string; mode: string }) {
  const active = useSelectedLayoutSegment();
  const router = useRouter();

  // Re-render the list when any of my threads changes (new message, new quote, booking).
  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout>;
    const channel = supabase
      .channel(`threads:${viewerId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "threads", filter: `${mode === "photographer" ? "photographer_id" : "client_id"}=eq.${viewerId}` },
        () => {
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), 250);
        },
      )
      .subscribe();
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [viewerId, mode, router]);

  if (!threads.length) {
    return (
      <div className="p-6 text-center">
        <p className="text-lg">No conversations yet.</p>
        <p className="mt-1 text-sm italic text-muted">
          {mode === "photographer" ? "Quote requests from clients will show up here." : "Message a photographer from their page to start one."}
        </p>
        {mode !== "photographer" && (
          <Link href="/photographers" className="btn btn-outline mt-4">
            Find a photographer
          </Link>
        )}
      </div>
    );
  }

  return (
    <ul>
      {threads.map((t) => (
        <li key={t.id}>
          <Link
            href={`/messages/${t.id}`}
            className={`flex gap-3 border-b border-l-2 border-b-rule-soft px-4 py-3.5 transition-colors hover:bg-paper ${
              active === t.id ? "border-l-rust bg-paper" : "border-l-transparent"
            }`}
          >
            <Avatar name={t.name} src={t.avatar} size={38} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className={`truncate ${t.unread ? "font-semibold" : ""}`}>{t.name}</span>
                <span className="shrink-0 text-xs text-muted">{messageTime(t.last_message_at)}</span>
              </div>
              <p className="truncate text-sm italic text-ink-soft">{threadSubject(t)}</p>
              <p className={`truncate text-sm ${t.unread ? "text-ink" : "text-muted"}`}>
                {t.unread && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rust align-middle" />}
                {t.preview}
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
