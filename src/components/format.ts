import { BUSINESS_TIME_ZONE } from "@/config";

/** "Mon 11 Jan 2027" */
export function formatDate(date: string): string {
  return new Date(date)
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
    .replace(",", "");
}

export function formatTimestamp(at: Date): string {
  return at.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: BUSINESS_TIME_ZONE,
  });
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
