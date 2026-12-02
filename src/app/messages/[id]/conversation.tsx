"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Avatar } from "@/components/avatar";
import { clock, hoursLabel, longDate, messageTime, money } from "@/lib/format";
import { markThreadRead } from "@/app/actions/threads";
import { QuoteForm } from "./quote-form";

type Message = { id: string; sender_id: string; kind: "text" | "quote" | "system"; body: string; quote_id: string | null; created_at: string };
export type QuoteView = {
  id: string;
  amount_cents: number;
  hours: number;
  event_date: string;
  start_time: string;
  notes: string;
  status: "sent" | "accepted" | "superseded";
};

type Props = {
  threadId: string;
  viewerId: string;
  role: "client" | "photographer";
  other: { name: string; avatar: string | null; href: string | null };
  firstNames: { photographer: string; client: string };
  subject: string;
  initialMessages: Message[];
  quotes: QuoteView[];
  booking: { reference: string; amount_cents: number } | null;
  calendar: { google: string; ics: string } | null;
  quoteDefaults: { event_date: string };
  today: string;
  needsPayoutSetup: boolean;
};

export function Conversation(props: Props) {
  const { threadId, viewerId, role, other, firstNames, subject, quotes, booking, calendar } = props;
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(props.initialMessages);
  const [quoting, setQuoting] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const liveQuote = quotes.find((q) => q.status === "sent") ?? null;
  const quoteById = useMemo(() => new Map(quotes.map((q) => [q.id, q])), [quotes]);

  // Merge in server data after a refresh (new quote, booking) without dropping live messages.
  const [seenInitial, setSeenInitial] = useState(props.initialMessages);
  if (seenInitial !== props.initialMessages) {
    setSeenInitial(props.initialMessages);
    const byId = new Map(messages.map((m) => [m.id, m]));
    for (const m of props.initialMessages) byId.set(m.id, m);
    setMessages([...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at)));
  }

  useEffect(() => {
    markThreadRead(threadId);
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${threadId}:${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `thread_id=eq.${threadId}` }, (payload) => {
        const m = payload.new as Message;
        setMessages((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));
        if (m.sender_id !== viewerId) markThreadRead(threadId);
        if (m.kind !== "text") router.refresh();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [threadId, viewerId, router]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, [messages.length, quoting]);

  const helper =
    role === "client"
      ? `Work out the location, time, and type of shoot with ${firstNames.photographer} here. Once ${firstNames.photographer} has the gist, they’ll send a quote — accept it to book, or keep chatting if you need to.`
      : `Work out the location, time, and type of shoot with ${firstNames.client} here. Once you have the gist, send a quote — ${firstNames.client} can accept it to book, or message you with questions.`;

  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/messages" className="text-muted md:hidden" aria-label="All conversations">
            ←
          </Link>
          <Avatar name={other.name} src={other.avatar} size={36} />
          <div className="min-w-0">
            <p className="truncate text-lg leading-tight">{other.name}</p>
            <p className="truncate text-sm italic text-ink-soft">{subject}</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          {other.href && (
            <Link href={other.href} className="btn btn-outline !px-3 !py-2">
              View profile
            </Link>
          )}
          {booking ? (
            <span className="btn btn-outline !cursor-default !border-ink !px-3 !py-2">Booked ✓</span>
          ) : role === "client" ? (
            liveQuote ? (
              <Link href={`/checkout/${threadId}`} className="btn btn-primary !px-3 !py-2">
                Book · {money(liveQuote.amount_cents)}
              </Link>
            ) : (
              <span
                className="btn btn-outline !px-3 !py-2"
                aria-disabled="true"
                title={`Available once ${firstNames.photographer} sends a quote`}
              >
                Book
              </span>
            )
          ) : (
            <button type="button" onClick={() => setQuoting((q) => !q)} className={`btn !px-3 !py-2 ${quoting ? "btn-outline" : "btn-primary"}`}>
              {quoting ? "Close" : liveQuote ? "Update quote" : "Send a quote"}
            </button>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 scroll-quiet">
        <p className="mx-auto mb-5 max-w-md text-center text-sm italic text-muted">{helper}</p>

        {booking && calendar && (
          <div className="mx-auto mb-5 max-w-md border border-ink px-4 py-3 text-center">
            <p className="eyebrow !text-ink">Booked · Ref. {booking.reference}</p>
            <p className="mt-1 text-sm">
              Add to calendar:{" "}
              <a href={calendar.google} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                Google
              </a>{" "}
              ·{" "}
              <a href={calendar.ics} className="underline underline-offset-4">
                Apple / Outlook (.ics)
              </a>
            </p>
          </div>
        )}

        <ol className="space-y-3">
          {messages.map((m) => {
            const mine = m.sender_id === viewerId;
            if (m.kind === "system")
              return (
                <li key={m.id} className="py-1 text-center text-sm italic text-muted">
                  {m.body}
                </li>
              );
            if (m.kind === "quote") {
              const q = m.quote_id ? quoteById.get(m.quote_id) : undefined;
              return (
                <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  {q ? <QuoteCard q={q} canBook={role === "client" && q.status === "sent" && !booking} threadId={threadId} /> : null}
                </li>
              );
            }
            return (
              <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap px-4 py-2.5 leading-relaxed sm:max-w-[70%] ${
                    mine ? "bg-ink text-paper" : "border border-rule bg-sheet"
                  }`}
                >
                  {m.body}
                </p>
                <span className="mt-1 text-xs text-muted">
                  {mine ? "You" : other.name.split(" ")[0]} · {messageTime(m.created_at)}
                </span>
              </li>
            );
          })}
        </ol>
        <div ref={bottom} />
      </div>

      {quoting && role === "photographer" && !booking && (
        <div className="border-t border-rule bg-paper px-4 py-4 sm:px-5">
          {props.needsPayoutSetup ? (
            <p className="text-sm">
              Set up payouts before sending quotes, so clients can pay you.{" "}
              <Link href="/profile/payouts" className="underline underline-offset-4">
                Get paid →
              </Link>
            </p>
          ) : (
            <QuoteForm
              threadId={threadId}
              defaults={liveQuote ?? { event_date: props.quoteDefaults.event_date }}
              today={props.today}
              onSent={() => setQuoting(false)}
            />
          )}
        </div>
      )}

      <Composer threadId={threadId} viewerId={viewerId} placeholder={`Write to ${other.name.split(" ")[0]}…`} onSent={(m) => setMessages((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]))} />
    </>
  );
}

function QuoteCard({ q, canBook, threadId }: { q: QuoteView; canBook: boolean; threadId: string }) {
  const old = q.status === "superseded";
  return (
    <div className={`w-full max-w-sm border bg-sheet px-4 py-3 ${old ? "border-rule opacity-60" : "border-ink"}`}>
      <div className="flex items-baseline justify-between">
        <span className="eyebrow">{q.status === "accepted" ? "Quote · accepted" : old ? "Quote · replaced" : "Quote"}</span>
        <span className={`text-2xl ${old ? "line-through" : ""}`}>{money(q.amount_cents)}</span>
      </div>
      <p className="mt-1 text-sm">
        {longDate(q.event_date)}
        <br />
        {clock(q.start_time)} · {hoursLabel(q.hours)}
      </p>
      {q.notes && <p className="mt-2 text-sm italic text-ink-soft">{q.notes}</p>}
      {canBook && (
        <Link href={`/checkout/${threadId}`} className="btn btn-primary mt-3 w-full !py-2">
          Accept &amp; book
        </Link>
      )}
    </div>
  );
}

function Composer({ threadId, viewerId, placeholder, onSent }: { threadId: string; viewerId: string; placeholder: string; onSent: (m: Message) => void }) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    const { data, error } = await createClient()
      .from("messages")
      .insert({ thread_id: threadId, sender_id: viewerId, body: text })
      .select("id, sender_id, kind, body, quote_id, created_at")
      .single();
    setSending(false);
    if (error || !data) {
      setError("Message didn't send. Try again.");
      return;
    }
    setBody("");
    onSent(data);
  }

  return (
    <form
      className="flex items-end gap-2 border-t border-rule px-4 py-3 sm:px-5"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label className="sr-only" htmlFor="composer">
        Message
      </label>
      <textarea
        id="composer"
        rows={1}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            send();
          }
        }}
        placeholder={placeholder}
        className="field max-h-40 min-h-[2.6rem] flex-1 resize-none !py-2"
      />
      <button className="btn btn-primary !py-2.5" disabled={!body.trim() || sending}>
        Send
      </button>
      {error && (
        <span className="text-sm text-rust" role="alert">
          {error}
        </span>
      )}
    </form>
  );
}
