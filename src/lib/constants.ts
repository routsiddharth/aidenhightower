export const SPECIALTIES = ["Wedding", "Event", "Headshots", "Graduation", "Sports", "Portrait"] as const;
export type Specialty = (typeof SPECIALTIES)[number];

export const CITIES = ["New York", "Brooklyn", "Queens", "Jersey City"] as const;

export const SITE = {
  name: "Portfolio",
  place: "New York",
  established: "2026",
  motto: "Working photographers, booked by the hour",
  contactEmail: "hello@example.com",
};

/** Smallest quote allowed, so card fees don't swallow tiny bookings. */
export const MIN_QUOTE_CENTS = 2500;
