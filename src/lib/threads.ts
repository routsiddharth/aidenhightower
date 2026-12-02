import { monthYear } from "./format";

/** Subject line: event type, date, location — e.g. "Wedding — June, Brooklyn". */
export function threadSubject(t: { event_type: string; event_date: string | null; location: string }) {
  const parts = [t.event_date ? monthYear(t.event_date) : null, t.location || null].filter(Boolean);
  return parts.length ? `${t.event_type} — ${parts.join(", ")}` : t.event_type;
}
