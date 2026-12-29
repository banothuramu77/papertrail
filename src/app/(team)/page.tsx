import Link from "next/link";
import { formatDate } from "@/components/format";
import { Notes, orderNotes, StageText, TimingBadge } from "@/components/OrderBadges";
import { findDuplicates } from "@/domain/duplicates";
import { dueDate, timingOf } from "@/domain/timing";
import { SERVICE_NAMES, STAGE_NAMES, STAGES } from "@/domain/types";
import { today } from "@/server/clock";
import { db } from "@/server/db";

const TIMING_FILTERS = [
  { value: undefined, label: "Any" },
  { value: "LATE", label: "Late" },
  { value: "AT_RISK", label: "At risk" },
];

function filterUrl(stage?: string, timing?: string): string {
  const query = new URLSearchParams();
  if (stage) query.set("stage", stage);
  if (timing) query.set("timing", timing);
  return query.size > 0 ? `/?${query}` : "/";
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const stage = STAGES.find((value) => value === query.stage);
  const timing = TIMING_FILTERS.find((filter) => filter.value === query.timing)?.value;

  const now = today();
  const orders = await db.order.findMany();
  const duplicates = findDuplicates(orders);
  const inStage = orders.filter((order) => !stage || order.stage === stage);
  const inTiming = orders.filter((order) => !timing || timingOf(order, now) === timing);

  // Open orders first, soonest due at the top.
  const shown = inStage
    .filter((order) => inTiming.includes(order))
    .sort(
      (a, b) =>
        Number(a.stage === "DELIVERED") - Number(b.stage === "DELIVERED") ||
        dueDate(a).localeCompare(dueDate(b)) ||
        a.reference.localeCompare(b.reference),
    );

  return (
    <>
      <h1>Orders</h1>
      <div className="filters">
        <span>Due</span>
        {TIMING_FILTERS.map(({ value, label }) => (
          <Link key={label} href={filterUrl(stage, value)} aria-current={timing === value || undefined}>
            {label} ({inStage.filter((order) => !value || timingOf(order, now) === value).length})
          </Link>
        ))}
      </div>
      <div className="filters">
        <span>Stage</span>
        {[undefined, ...STAGES].map((value) => (
          <Link key={value ?? "any"} href={filterUrl(value, timing)} aria-current={stage === value || undefined}>
            {value ? STAGE_NAMES[value] : "Any"} (
            {inTiming.filter((order) => !value || order.stage === value).length})
          </Link>
        ))}
      </div>

      {shown.length === 0 ? (
        <p>No orders match these filters.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Service</th>
                <th>Stage</th>
                <th>Due</th>
                <th>Status</th>
                <th>Look at</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((order) => (
                <tr key={order.reference}>
                  <td>
                    <Link href={`/orders/${order.reference}`}>{order.reference}</Link>
                  </td>
                  <td>{order.customerName}</td>
                  <td>{SERVICE_NAMES[order.service]}</td>
                  <td>
                    <StageText order={order} />
                  </td>
                  <td className="date">{formatDate(dueDate(order))}</td>
                  <td>
                    <TimingBadge order={order} today={now} />
                  </td>
                  <td>
                    <Notes notes={orderNotes(order, duplicates.get(order.reference) ?? [], now)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
