import { APP_TODAY, BUSINESS_TIME_ZONE } from "@/config";

function actualDate(at: Date): string {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIME_ZONE }).format(at);
}

/** Today's date as YYYY-MM-DD. */
export function today(): string {
  return APP_TODAY === "real" ? actualDate(new Date()) : APP_TODAY;
}

/** Timestamp for history: the actual time of day, on the date the app treats as today. */
export function now(): Date {
  const actual = new Date();
  const shift = Date.parse(today()) - Date.parse(actualDate(actual));
  return new Date(actual.getTime() + shift);
}
