import { createHmac } from "node:crypto";
import { SITE } from "./constants";

export type CalendarEvent = {
  uid: string;
  title: string;
  date: string; // YYYY-MM-DD (New York local)
  start: string; // HH:MM[:SS]
  hours: number;
  location: string;
  description: string;
};

const TZ = "America/New_York";

function stamp(date: string, time: string, addHours = 0) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, hh, mm) + addHours * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}T${p(t.getUTCHours())}${p(t.getUTCMinutes())}00`;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function toICS(events: CalendarEvent[], name = SITE.name) {
  const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${SITE.name}//Bookings//EN`,
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${esc(name)}`,
    `X-WR-TIMEZONE:${TZ}`,
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.uid}@portfolio`,
      `DTSTAMP:${now}`,
      `DTSTART;TZID=${TZ}:${stamp(e.date, e.start)}`,
      `DTEND;TZID=${TZ}:${stamp(e.date, e.start, e.hours)}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(e.location)}`,
      `DESCRIPTION:${esc(e.description)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.join("\r\n");
}

export function googleCalendarUrl(e: CalendarEvent) {
  const sp = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(e.date, e.start)}/${stamp(e.date, e.start, e.hours)}`,
    ctz: TZ,
    location: e.location,
    details: e.description,
  });
  return `https://calendar.google.com/calendar/render?${sp}`;
}

function feedSecret() {
  return process.env.CALENDAR_FEED_SECRET || process.env.SUPABASE_SECRET_KEY || "dev-calendar-secret";
}

/** Private, unguessable signature for a person's calendar subscription feed. */
export function feedSignature(userId: string) {
  return createHmac("sha256", feedSecret()).update(`calendar:${userId}`).digest("hex").slice(0, 32);
}
