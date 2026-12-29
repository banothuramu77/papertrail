import Link from "next/link";
import { formatDate, plural } from "@/components/format";
import { Notes, orderNotes } from "@/components/OrderBadges";
import { DAILY_CAPACITY } from "@/config";
import { findDuplicates } from "@/domain/duplicates";
import { pickForToday, type Pick } from "@/domain/picks";
import { SERVICE_NAMES, STAGE_NAMES } from "@/domain/types";
import { today } from "@/server/clock";
import { db } from "@/server/db";

function why({ daysLeft, stepsLeft, deadline, deadlineIsCustomers }: Pick, now: string): string {
  const whose = deadlineIsCustomers ? "Customer's date" : "Due date";
  const steps = `${plural(stepsLeft, "step")} left`;
  if (deadline < now) return `${whose} passed on ${formatDate(deadline)}, ${steps}`;
  if (daysLeft === 0) return `${whose} is today, ${steps}`;
  return `${whose} is in ${plural(daysLeft, "working day")}, ${steps}`;
}

export default async function TodayPage() {
  const now = today();
  const orders = await db.order.findMany();
  const duplicates = findDuplicates(orders);
  const { picks, leftOut, onHold } = pickForToday(orders, now, DAILY_CAPACITY);

  const renderPick = (pick: Pick) => (
    <li key={pick.order.reference}>
      <Link href={`/orders/${pick.order.reference}`}>{pick.order.reference}</Link>{" "}
      {pick.order.customerName}, {SERVICE_NAMES[pick.order.service]},{" "}
      <strong>{STAGE_NAMES[pick.order.stage]}</strong>
      <div>{why(pick, now)}</div>
      <Notes notes={orderNotes(pick.order, duplicates.get(pick.order.reference) ?? [], now)} />
    </li>
  );

  return (
    <>
      <h1>Work on these first</h1>
      <p className="muted">
        Ordered by how little time is left for the steps that remain, counting one working day per
        step. The deadline is our due date or the customer&apos;s, whichever is sooner. The list
        updates as orders move.
      </p>
      {picks.length === 0 ? <p>Nothing to work on.</p> : <ol className="picks">{picks.map(renderPick)}</ol>}
      {leftOut > 0 && <p>{plural(leftOut, "more order")} can wait until after these.</p>}

      {onHold.length > 0 && (
        <>
          <h2>On hold: can any of these restart?</h2>
          <p className="muted">These can&apos;t move until the hold ends, so they aren&apos;t counted above.</p>
          <ul className="picks">{onHold.map(renderPick)}</ul>
        </>
      )}
    </>
  );
}
