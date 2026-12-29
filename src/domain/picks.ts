import { dueDate } from "./timing";
import { STEPS, type Order } from "./types";
import { workingDaysBetween } from "./workingDays";

export type Pick = {
  order: Order;
  /** Our due date or the customer's needed-by date, whichever comes first. */
  deadline: string;
  deadlineIsCustomers: boolean;
  /** Working days from today to the deadline. Negative once it has passed. */
  daysLeft: number;
  stepsLeft: number;
  /** Spare days if every remaining step takes one working day. Lower is more urgent. */
  slack: number;
};

function assess(order: Order, today: string): Pick {
  const due = dueDate(order);
  const deadlineIsCustomers = order.neededBy !== null && order.neededBy < due;
  const deadline = deadlineIsCustomers ? order.neededBy! : due;
  const step = order.stage === "ON_HOLD" ? order.heldFrom : order.stage;
  const stepsLeft = STEPS.length - 1 - STEPS.findIndex((s) => s === step);
  const daysLeft = workingDaysBetween(today, deadline);
  return { order, deadline, deadlineIsCustomers, daysLeft, stepsLeft, slack: daysLeft - stepsLeft };
}

function byUrgency(a: Pick, b: Pick): number {
  return (
    a.slack - b.slack ||
    a.deadline.localeCompare(b.deadline) ||
    a.order.receivedOn.localeCompare(b.order.receivedOn) ||
    a.order.reference.localeCompare(b.order.reference)
  );
}

/**
 * Which orders should the operations lead work on today?
 * Orders on hold are returned separately: they can't move until the hold ends, so they
 * shouldn't use up her slots, but she still needs to see them.
 */
export function pickForToday(orders: Order[], today: string, capacity: number) {
  const open = orders
    .filter((order) => order.stage !== "DELIVERED")
    .map((order) => assess(order, today))
    .sort(byUrgency);
  const workable = open.filter((pick) => pick.order.stage !== "ON_HOLD");
  return {
    picks: workable.slice(0, capacity),
    leftOut: workable.length - Math.min(workable.length, capacity),
    onHold: open.filter((pick) => pick.order.stage === "ON_HOLD"),
  };
}
