/** Shared by the server page and the client filters: URL <-> filter state. */
export const RATE_CEIL = 400;

export type FilterState = { city: string; type: string; max: number; yrs: number };

export function toQuery(v: FilterState) {
  const sp = new URLSearchParams();
  if (v.type) sp.set("type", v.type);
  if (v.city) sp.set("city", v.city);
  if (v.max && v.max < RATE_CEIL) sp.set("max", String(v.max));
  if (v.yrs) sp.set("yrs", String(v.yrs));
  return sp.size ? `?${sp}` : "";
}
