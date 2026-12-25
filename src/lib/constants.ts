export const SPECIALTIES = ["Wedding", "Event", "Headshots", "Graduation", "Sports", "Portrait"] as const;
export type Specialty = (typeof SPECIALTIES)[number];

export const CITIES = ["New York", "Brooklyn", "Queens", "Jersey City"] as const;

export const SITE = {
  name: "Portfolio",
  place: "New York",
  established: "2026",
  motto: "Working photographers, booked by the hour",
  /** Placeholder until the real inbox exists. Set CONTACT_EMAIL to replace it. */
  contactEmail: process.env.CONTACT_EMAIL || "hello@example.com",
};

export const CONTACT_ISSUES = ["General inquiry", "Quote request", "Feedback", "Other"] as const;

/** Smallest quote allowed, so card fees don't swallow tiny bookings. */
export const MIN_QUOTE_CENTS = 2500;
