import { notFound } from "next/navigation";
import { formatDate, formatTimestamp } from "@/components/format";
import { Notes, orderNotes, StageText, TimingBadge } from "@/components/OrderBadges";
import { findDuplicates } from "@/domain/duplicates";
import { dueDate } from "@/domain/timing";
import { nextStep } from "@/domain/transitions";
import { SERVICE_NAMES, STAGE_NAMES } from "@/domain/types";
import { today } from "@/server/clock";
import { db } from "@/server/db";
import { OrderActions } from "./OrderActions";

const EVENT_NAMES = {
  MOVED: "Moved",
  PUT_ON_HOLD: "Put on hold",
  TAKEN_OFF_HOLD: "Taken off hold",
};

export default async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const order = await db.order.findUnique({
    where: { reference },
    include: { events: { orderBy: { id: "desc" } } },
  });
  if (!order) notFound();

  const now = today();
  const sameCustomer = await db.order.findMany({ where: { email: order.email } });
  const duplicates = findDuplicates(sameCustomer).get(reference) ?? [];

  return (
    <>
      <h1>
        {order.reference} <TimingBadge order={order} today={now} />
      </h1>
      <Notes notes={orderNotes(order, duplicates, now)} />
      <dl>
        <dt>Customer</dt>
        <dd>
          {order.customerName}, {order.email}
        </dd>
        <dt>Service</dt>
        <dd>{SERVICE_NAMES[order.service]}</dd>
        <dt>Stage</dt>
        <dd>
          <StageText order={order} /> since {formatDate(order.stageSince)}
        </dd>
        <dt>Received</dt>
        <dd>{formatDate(order.receivedOn)}</dd>
        <dt>Due</dt>
        <dd>{formatDate(dueDate(order))}</dd>
        <dt>Customer needs it by</dt>
        <dd>{order.neededBy ? formatDate(order.neededBy) : "Not given"}</dd>
      </dl>

      {order.stage === "DELIVERED" ? (
        <p>This order is delivered, so it can&apos;t be changed.</p>
      ) : (
        <OrderActions
          key={order.stage}
          reference={order.reference}
          onHold={order.stage === "ON_HOLD"}
          next={nextStep(order.stage)}
        />
      )}

      <h2>History</h2>
      {order.events.length === 0 && (
        <p className="muted">No changes made in this app yet. Earlier changes weren&apos;t in the imported data.</p>
      )}
      <ol className="history">
        {order.events.map((event) => (
          <li key={event.id}>
            <strong>{EVENT_NAMES[event.type]}</strong>: {STAGE_NAMES[event.fromStage]} →{" "}
            {STAGE_NAMES[event.toStage]}
            {event.reason && <> (reason: {event.reason})</>}
            <div className="muted">
              {event.actor}, {formatTimestamp(event.at)}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
