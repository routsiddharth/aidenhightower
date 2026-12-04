import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireViewer, type Viewer } from "@/lib/viewer";
import { requestToday } from "@/lib/today";
import { stripeEnabled } from "@/lib/stripe";
import { payoutCents } from "@/lib/bookings";
import { feedSignature } from "@/lib/calendar";
import { siteUrl } from "@/lib/email";
import { clock, hoursLabel, longDate, money, shortDate } from "@/lib/format";
import { Avatar } from "@/components/avatar";
import { Stars } from "@/components/stars";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfilePage() {
  return (
    <div className="page max-w-3xl pt-8">
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  const viewer = await requireViewer("/profile");
  return viewer.mode === "photographer" ? <PhotographerDashboard viewer={viewer} /> : <ClientDashboard viewer={viewer} />;
}

type BookingRow = {
  id: string;
  reference: string;
  thread_id: string;
  event_type: string;
  event_date: string;
  start_time: string;
  hours: number;
  location: string;
  amount_cents: number;
  platform_fee_cents: number;
  status: string;
  name: string;
  avatar: string | null;
  slug?: string;
  reviewed?: { rating: number } | null;
};

/* ------------------------------------------------------------------ client */

async function ClientDashboard({ viewer }: { viewer: Viewer }) {
  const supabase = await createClient();
  const today = await requestToday();
  const [{ data: bookings }, { data: threads }, { data: reviews }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, photographer:photographer_profiles!bookings_photographer_id_fkey(display_name, portrait_url, slug)")
      .eq("client_id", viewer.id)
      .order("event_date"),
    supabase
      .from("threads")
      .select("*, photographer:photographer_profiles!threads_photographer_id_fkey(display_name, portrait_url)")
      .eq("client_id", viewer.id)
      .in("status", ["inquiry", "quoted"])
      .order("last_message_at", { ascending: false }),
    supabase.from("reviews").select("booking_id, rating").eq("client_id", viewer.id),
  ]);
  const reviewed = new Map((reviews ?? []).map((r) => [r.booking_id, r]));
  const rows: BookingRow[] = (bookings ?? []).map((b) => ({
    ...b,
    hours: Number(b.hours),
    name: b.photographer?.display_name ?? "Photographer",
    avatar: b.photographer?.portrait_url ?? null,
    slug: b.photographer?.slug,
    reviewed: reviewed.get(b.id) ?? null,
  }));
  const upcoming = rows.filter((b) => b.event_date >= today && b.status !== "cancelled");
  const past = rows.filter((b) => b.event_date < today).reverse();

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={viewer.profile.full_name} src={viewer.profile.avatar_url} size={64} />
          <div>
            <p className="eyebrow">Your profile</p>
            <h1 className="text-4xl leading-tight">{viewer.profile.full_name || "Welcome"}</h1>
            <p className="italic text-muted">
              {viewer.profile.city}, NY · Member since {new Date(viewer.profile.created_at).getFullYear()}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/profile/edit" className="btn btn-outline">
            Edit profile
          </Link>
          {!viewer.photographer && (
            <Link href="/profile/photographer" className="btn btn-primary">
              Become a photographer
            </Link>
          )}
        </div>
      </header>

      <Section title={`Upcoming bookings (${upcoming.length})`}>
        {upcoming.length ? (
          upcoming.map((b) => <BookingCard key={b.id} b={b} viewerId={viewer.id} />)
        ) : (
          <Empty>
            Nothing booked yet.{" "}
            <Link href="/photographers" className="text-ink underline underline-offset-4">
              Find a photographer
            </Link>
          </Empty>
        )}
      </Section>

      <Section title={`Quote requests (${threads?.length ?? 0})`}>
        {threads?.length ? (
          <ul>
            {threads.map((t) => (
              <li key={t.id}>
                <Link href={`/messages/${t.id}`} className="flex items-baseline justify-between gap-4 border-b border-rule-soft py-3 hover:bg-sheet">
                  <span>
                    <span className="block">{t.photographer?.display_name}</span>
                    <span className="text-sm italic text-muted">
                      Quote request — {t.event_type}
                      {t.event_date ? `, ${shortDate(t.event_date)}` : ""}
                    </span>
                  </span>
                  <span className={`eyebrow ${t.status === "quoted" ? "!text-rust" : ""}`}>
                    {t.status === "quoted" ? "Quote ready — book now" : "Awaiting quote"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No open requests.</Empty>
        )}
      </Section>

      <Section id="past" title={`Past bookings (${past.length})`}>
        {past.length ? (
          past.map((b) => (
            <BookingCard key={b.id} b={b} viewerId={viewer.id} past>
              {b.reviewed ? (
                <span className="text-sm text-muted">
                  Your review: <Stars value={b.reviewed.rating} />
                </span>
              ) : b.status === "completed" || b.status === "paid_out" ? (
                <ReviewForm bookingId={b.id} firstName={b.name.split(" ")[0]} />
              ) : null}
            </BookingCard>
          ))
        ) : (
          <Empty>Your finished shoots will appear here.</Empty>
        )}
      </Section>

      <CalendarFeed viewerId={viewer.id} />
    </>
  );
}

/* ------------------------------------------------------------ photographer */

async function PhotographerDashboard({ viewer }: { viewer: Viewer }) {
  const p = viewer.photographer!;
  const supabase = await createClient();
  const today = await requestToday();
  const [{ data: bookings }, { data: threads }, { count: photoCount }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, client:profiles!bookings_client_id_fkey(full_name, avatar_url)")
      .eq("photographer_id", viewer.id)
      .order("event_date"),
    supabase
      .from("threads")
      .select("*, client:profiles!threads_client_id_fkey(full_name, avatar_url)")
      .eq("photographer_id", viewer.id)
      .in("status", ["inquiry", "quoted"])
      .order("last_message_at", { ascending: false }),
    supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("photographer_id", viewer.id),
  ]);
  const rows: BookingRow[] = (bookings ?? []).map((b) => ({
    ...b,
    hours: Number(b.hours),
    name: b.client?.full_name || "Client",
    avatar: b.client?.avatar_url ?? null,
  }));
  const upcoming = rows.filter((b) => b.event_date >= today && b.status !== "cancelled");
  const past = rows.filter((b) => b.event_date < today).reverse();
  const pending = rows.filter((b) => b.status === "paid" || b.status === "completed").reduce((s, b) => s + payoutCents(b), 0);
  const paid = rows.filter((b) => b.status === "paid_out").reduce((s, b) => s + payoutCents(b), 0);
  const needsQuote = (threads ?? []).filter((t) => t.status === "inquiry").length;

  const setup = [
    { done: (photoCount ?? 0) >= 3, label: "Add at least three photographs", href: "/profile/portfolio" },
    { done: !stripeEnabled() || p.stripe_onboarded, label: "Set up payouts so clients can pay you", href: "/profile/payouts" },
    { done: p.published, label: "Publish your page", href: "/profile/photographer" },
  ].filter((s) => !s.done);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={p.display_name} src={p.portrait_url} size={64} />
          <div>
            <p className="eyebrow">Photographer view</p>
            <h1 className="text-4xl leading-tight">{p.display_name}</h1>
            <p className="italic text-muted">
              {p.specialties.join(" · ")} · from {money(p.starting_rate_cents)}/hr
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.published && (
            <Link href={`/p/${p.slug}`} className="btn btn-outline">
              View page
            </Link>
          )}
          <Link href="/profile/photographer" className="btn btn-outline">
            Edit profile
          </Link>
          <Link href="/profile/portfolio" className="btn btn-primary">
            Edit portfolio
          </Link>
        </div>
      </header>

      {setup.length > 0 && (
        <div className="mt-6 border border-rust bg-rust-soft/40 p-4">
          <p className="eyebrow !text-rust">Finish setting up</p>
          <ul className="mt-2 space-y-1">
            {setup.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="underline underline-offset-4">
                  {s.label} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 grid grid-cols-3 border-y border-rule text-center">
        <Stat label="Needs a quote" value={String(needsQuote)} />
        <Stat label="Payout pending" value={money(pending)} />
        <Stat label="Paid to you" value={money(paid)} />
      </div>

      <Section title={`Quote requests (${threads?.length ?? 0})`}>
        {threads?.length ? (
          <ul>
            {threads.map((t) => (
              <li key={t.id}>
                <Link href={`/messages/${t.id}`} className="flex items-baseline justify-between gap-4 border-b border-rule-soft py-3 hover:bg-sheet">
                  <span>
                    <span className="block">{t.client?.full_name || "Client"}</span>
                    <span className="text-sm italic text-muted">
                      {t.event_type}
                      {t.event_date ? ` — ${shortDate(t.event_date)}` : ""}
                      {t.location ? `, ${t.location}` : ""}
                    </span>
                  </span>
                  <span className={`eyebrow ${t.status === "inquiry" ? "!text-rust" : ""}`}>
                    {t.status === "inquiry" ? "Send a quote" : "Quote sent"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No open requests right now.</Empty>
        )}
      </Section>

      <Section title={`Upcoming shoots (${upcoming.length})`}>
        {upcoming.length ? (
          upcoming.map((b) => <BookingCard key={b.id} b={b} viewerId={viewer.id} photographer />)
        ) : (
          <Empty>No shoots booked yet.</Empty>
        )}
      </Section>

      <Section title={`Past shoots (${past.length})`}>
        {past.length ? (
          past.map((b) => <BookingCard key={b.id} b={b} viewerId={viewer.id} photographer past />)
        ) : (
          <Empty>Completed shoots and payouts will appear here.</Empty>
        )}
      </Section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/profile/calendar" className="btn btn-outline">
          Availability calendar
        </Link>
        {stripeEnabled() && (
          <Link href="/profile/payouts" className="btn btn-outline">
            Payouts
          </Link>
        )}
      </div>
      <CalendarFeed viewerId={viewer.id} />
    </>
  );
}

/* ----------------------------------------------------------------- pieces */

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-40">
      <h2 className="eyebrow rule-double pb-1 pt-2 !text-ink">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-3 italic text-muted">{children}</p>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-r border-rule py-4 last:border-0">
      <p className="text-2xl">{value}</p>
      <p className="eyebrow mt-0.5 !text-[0.62rem]">{label}</p>
    </div>
  );
}

const STATUS: Record<string, string> = { paid: "Paid", completed: "Completed", paid_out: "Paid out", cancelled: "Cancelled" };

function BookingCard({
  b,
  photographer,
  past,
  children,
}: {
  b: BookingRow;
  viewerId: string;
  photographer?: boolean;
  past?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`card mt-3 flex flex-wrap items-start gap-4 p-4 ${past ? "opacity-90" : ""}`}>
      <Avatar name={b.name} src={b.avatar} size={52} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg leading-tight">{b.name}</p>
          <p className="text-lg">{money(photographer ? payoutCents(b) : b.amount_cents, { cents: true })}</p>
        </div>
        <p className="text-sm">
          {longDate(b.event_date)} · {clock(b.start_time)} · {hoursLabel(b.hours)}
        </p>
        <p className="text-sm italic text-muted">
          {b.event_type}
          {b.location ? ` · ${b.location}` : ""} · Ref. {b.reference}
          {photographer && ` · ${STATUS[b.status]}${b.status === "paid" ? " — payout after the shoot" : ""}`}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link href={`/messages/${b.thread_id}`} className="underline underline-offset-4">
            Messages
          </Link>
          {!past && (
            <a href={`/api/bookings/${b.id}/ics`} className="underline underline-offset-4">
              Add to calendar
            </a>
          )}
          {b.slug && (
            <Link href={`/p/${b.slug}`} className="underline underline-offset-4">
              Profile
            </Link>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}

function CalendarFeed({ viewerId }: { viewerId: string }) {
  const url = siteUrl(`/api/calendar/${viewerId}/${feedSignature(viewerId)}.ics`);
  const webcal = url.replace(/^https?:/, "webcal:");
  return (
    <section className="mt-12 border-t border-rule pt-4 text-sm">
      <p className="eyebrow">Sync your bookings</p>
      <p className="mt-1 italic text-muted">
        Subscribe once and every booking shows up in Google, Apple, or Notion Calendar automatically.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noreferrer" className="underline underline-offset-4">
          Google Calendar
        </a>
        <a href={webcal} className="underline underline-offset-4">
          Apple Calendar
        </a>
        <input readOnly value={url} aria-label="Calendar feed URL" className="field min-w-0 flex-1 !py-1 text-xs" />
      </div>
    </section>
  );
}
