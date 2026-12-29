import { toCustomerView, type CustomerView } from "@/domain/customerView";
import { applyAction, RuleError, type OrderAction } from "@/domain/transitions";
import type { Order } from "@/domain/types";
import type { PrismaClient } from "@/generated/prisma/client";

export class NotFoundError extends Error {}

/** Checks the rules, then saves the change and its history entry together or not at all. */
export async function changeOrder(
  db: PrismaClient,
  reference: string,
  input: OrderAction,
  actor: string,
  clock: { today: string; now: Date },
): Promise<Order> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order) throw new NotFoundError(`There is no order ${reference}.`);

    const { type, reason, changes } = applyAction(order, input, clock.today);

    // Only update the order if it's still in the stage we checked.
    const { count } = await tx.order.updateMany({
      where: { reference, stage: order.stage },
      data: changes,
    });
    if (count === 0) {
      throw new RuleError("Someone else just changed this order. Reload the page and try again.");
    }

    await tx.orderEvent.create({
      data: {
        orderReference: reference,
        type,
        fromStage: order.stage,
        toStage: changes.stage,
        reason,
        actor,
        at: clock.now,
      },
    });
    return { ...order, ...changes };
  });
}

/** Returns null both for an unknown reference and for a wrong email, so callers can't tell which. */
export async function trackOrder(
  db: PrismaClient,
  reference: string,
  email: string,
  today: string,
): Promise<CustomerView | null> {
  const order = await db.order.findUnique({ where: { reference: reference.trim().toUpperCase() } });
  if (!order || order.email !== email.trim().toLowerCase()) return null;
  return toCustomerView(order, today);
}
