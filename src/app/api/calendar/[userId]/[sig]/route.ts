import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { feedSignature, toICS } from "@/lib/calendar";

/** Subscribable calendar feed (Google / Apple / Notion Calendar) of a person's bookings. */
export async function GET(_: Request, ctx: RouteContext<"/api/calendar/[userId]/[sig]">) {
  const { userId, sig } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(userId)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const clean = sig.replace(/\.ics$/, "");
  const expected = feedSignature(userId);
  if (clean.length !== expected.length || !timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const { data } = await createAdminClient()
    .from("bookings")
    .select(
      "*, client:profiles!bookings_client_id_fkey(full_name), photographer:photographer_profiles!bookings_photographer_id_fkey(display_name)",
    )
    .or(`client_id.eq.${userId},photographer_id.eq.${userId}`)
    .neq("status", "cancelled")
    .order("event_date");
  const events = (data ?? []).map((b) => {
    const asPhotographer = b.photographer_id === userId;
    return {
      uid: b.id,
      title: `${b.event_type} — ${asPhotographer ? b.client?.full_name || "Client" : b.photographer?.display_name}`,
      date: b.event_date,
      start: b.start_time,
      hours: Number(b.hours),
      location: b.location,
      description: `Portfolio booking ${b.reference}`,
    };
  });
  return new NextResponse(toICS(events, "Portfolio bookings"), {
    headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, max-age=900" },
  });
}
