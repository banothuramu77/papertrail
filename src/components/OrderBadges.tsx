import { dueDate, timingOf, type Timing } from "@/domain/timing";
import { STAGE_NAMES, type Order } from "@/domain/types";
import { workingDaysBetween } from "@/domain/workingDays";
import { formatDate, plural } from "./format";

const TIMING_NAMES: Record<Timing, string> = {
  LATE: "Late",
  AT_RISK: "At risk",
  ON_TRACK: "On track",
  DELIVERED: "Delivered",
};

export function TimingBadge({ order, today }: { order: Order; today: string }) {
  const timing = timingOf(order, today);
  return <span className={`badge ${timing.toLowerCase()}`}>{TIMING_NAMES[timing]}</span>;
}

export function StageText({ order }: { order: Order }) {
  return (
    <>
      {STAGE_NAMES[order.stage]}
      {order.heldFrom && <span className="muted"> (from {STAGE_NAMES[order.heldFrom]})</span>}
    </>
  );
}

/** Things about an order that a person should look at. */
export function orderNotes(order: Order, duplicates: string[], today: string): string[] {
  const due = dueDate(order);
  const notes: string[] = [];
  if (order.stage === "DELIVERED") {
    const daysLate = workingDaysBetween(due, order.stageSince);
    if (daysLate > 0) notes.push(`Delivered ${plural(daysLate, "working day")} late`);
    return notes;
  }
  if (order.stage === "ON_HOLD") {
    const days = plural(workingDaysBetween(order.stageSince, today), "working day");
    notes.push(`On hold for ${days}: ${order.holdReason || "no reason recorded, find out why"}`);
  }
  if (order.neededBy && order.neededBy < due) {
    notes.push(`Customer needs it by ${formatDate(order.neededBy)}, before our due date`);
  }
  if (duplicates.length > 0) notes.push(`Possible duplicate of ${duplicates.join(", ")}`);
  return notes;
}

export function Notes({ notes }: { notes: string[] }) {
  return notes.map((note) => (
    <div key={note} className="note">
      {note}
    </div>
  ));
}
