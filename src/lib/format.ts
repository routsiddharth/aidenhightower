export function money(cents: number, opts: { cents?: boolean } = {}) {
  const showCents = opts.cents ?? cents % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(cents / 100);
}

/** Parses a YYYY-MM-DD date column as a calendar day (no timezone shift). */
export function day(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function longDate(iso: string) {
  return day(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export function shortDate(iso: string) {
  return day(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function monthYear(iso: string) {
  return day(iso).toLocaleDateString("en-US", { month: "long" });
}

export function clock(time: string) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "p.m." : "a.m.";
  const hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}

export function hoursLabel(hours: number) {
  return `${Number(hours)} ${Number(hours) === 1 ? "hour" : "hours"}`;
}

export function messageTime(ts: string) {
  const date = new Date(ts);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  const t = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace("AM", "a.m.").replace("PM", "p.m.");
  if (sameDay) return t;
  const wd = date.toLocaleDateString("en-US", { weekday: "short" });
  const diff = (now.getTime() - date.getTime()) / 86400000;
  return diff < 6 ? `${wd} ${t}` : `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]!.toUpperCase())
      .join("") || "?"
  );
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function slugify(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}
