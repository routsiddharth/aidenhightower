import "server-only";
import { connection } from "next/server";
import { todayISO } from "./format";

/** Today's date at request time (opts the caller out of prerendering, as Cache Components requires). */
export async function requestToday() {
  await connection();
  return todayISO();
}
