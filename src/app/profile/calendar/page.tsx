import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { requireViewer } from "@/lib/viewer";
import { requestToday } from "@/lib/today";
import { AvailabilityCalendar } from "./calendar";

export const metadata: Metadata = { title: "Availability" };

export default function CalendarPage() {
  return (
    <div className="page max-w-3xl pt-8">
      <Link href="/profile" className="eyebrow hover:text-ink">
        ← Profile
      </Link>
      <h1 className="mt-2 text-4xl">Availability</h1>
      <p className="mb-6 italic text-muted">Click a day to block it. Clients can&rsquo;t request blocked or booked dates.</p>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const viewer = await requireViewer("/profile/calendar");
  if (!viewer.photographer) redirect("/profile/photographer");
  const today = await requestToday();
  const supabase = await createClient();
  const [{ data: blocked }, { data: bookings }] = await Promise.all([
    supabase.from("blocked_dates").select("day").eq("photographer_id", viewer.id).gte("day", today),
    supabase
      .from("bookings")
      .select("event_date, event_type, client:profiles!bookings_client_id_fkey(full_name)")
      .eq("photographer_id", viewer.id)
      .neq("status", "cancelled")
      .gte("event_date", today),
  ]);
  const booked = Object.fromEntries((bookings ?? []).map((b) => [b.event_date, `${b.event_type} · ${b.client?.full_name ?? ""}`]));
  return <AvailabilityCalendar today={today} blocked={(blocked ?? []).map((b) => b.day)} booked={booked} />;
}
