import { TARGET_DAYS, type Order } from "./types";
import { addWorkingDays } from "./workingDays";

export type Timing = "LATE" | "AT_RISK" | "ON_TRACK" | "DELIVERED";

const AT_RISK_WINDOW = 2;

export function dueDate(order: Pick<Order, "service" | "receivedOn">): string {
  return addWorkingDays(order.receivedOn, TARGET_DAYS[order.service]);
}

/** Holds don't pause the clock, so an order on hold can be late or at risk too. */
export function timingOf(order: Order, today: string): Timing {
  if (order.stage === "DELIVERED") return "DELIVERED";
  const due = dueDate(order);
  if (due < today) return "LATE";
  if (due <= addWorkingDays(today, AT_RISK_WINDOW)) return "AT_RISK";
  return "ON_TRACK";
}
