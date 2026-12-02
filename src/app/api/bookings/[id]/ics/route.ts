import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toICS } from "@/lib/calendar";

export async function GET(_: Request, ctx: RouteContext<"/api/bookings/[id]/ics">) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  // RLS: only the client or photographer on the booking can read it.
  const { data: b } = await supabase
    .from("bookings")
    .select("*, photographer:photographer_profiles!bookings_photographer_id_fkey(display_name)")
    .eq("id", id)
    .maybeSingle();
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = toICS([
    {
      uid: b.id,
      title: `${b.event_type} — ${b.photographer?.display_name ?? "Portfolio booking"}`,
      date: b.event_date,
      start: b.start_time,
      hours: Number(b.hours),
      location: b.location,
      description: `Portfolio booking ${b.reference}`,
    },
  ]);
  return new NextResponse(body, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${b.reference}.ics"` },
  });
}
