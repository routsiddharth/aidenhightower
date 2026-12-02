import { CITIES, SPECIALTIES } from "@/lib/constants";

/** "Where / What" search. A plain GET form, so it works before JS loads. */
export function SearchBar({ city = "", type = "" }: { city?: string; type?: string }) {
  return (
    <form action="/photographers" className="mx-auto flex w-full max-w-xl items-stretch border border-ink bg-sheet">
      <label className="flex-1 border-r border-rule px-4 py-2">
        <span className="eyebrow block !text-[0.6rem]">Where</span>
        <select name="city" defaultValue={city} className="w-full cursor-pointer bg-transparent py-0.5 outline-none">
          <option value="">Any city</option>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="flex-1 px-4 py-2">
        <span className="eyebrow block !text-[0.6rem]">What</span>
        <select name="type" defaultValue={type} className="w-full cursor-pointer bg-transparent py-0.5 outline-none">
          <option value="">Anything</option>
          {SPECIALTIES.map((s) => (
            <option key={s} value={s}>
              {s === "Headshots" ? "Professional headshots" : s === "Graduation" ? "Grad photos" : s === "Event" ? "Event photography" : s}
            </option>
          ))}
        </select>
      </label>
      <button className="flex w-14 items-center justify-center bg-ink text-paper hover:bg-ink-soft" aria-label="Search">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
    </form>
  );
}
