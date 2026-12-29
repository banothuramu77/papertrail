import { z } from "zod";
import { SERVICES, STAGES } from "@/domain/types";
import type { PrismaClient } from "@/generated/prisma/client";

const holdableStage = z.enum(STAGES).exclude(["ON_HOLD", "DELIVERED"]);

const orderRow = z
  .object({
    reference: z.string().trim().toUpperCase().min(1),
    customerName: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    service: z.enum(SERVICES),
    receivedOn: z.iso.date(),
    stage: z.enum(STAGES),
    stageSince: z.iso.date(),
    neededBy: z.iso.date().nullable(),
    heldFrom: holdableStage.nullable(),
    // May be missing on old orders on hold. We import those and flag them for the team.
    holdReason: z.string().trim().nullable(),
  })
  .refine((row) => (row.stage === "ON_HOLD") === (row.heldFrom !== null), {
    message: "heldFrom must be set when an order is on hold, and only then",
  });

/** Adds orders that aren't in the database yet. Never overwrites changes made in the app. */
export async function importOrders(db: PrismaClient, rows: unknown): Promise<number> {
  const orders = z.array(orderRow).parse(rows);
  const existing = new Set(
    (await db.order.findMany({ select: { reference: true } })).map((order) => order.reference),
  );
  const { count } = await db.order.createMany({
    data: orders.filter((order) => !existing.has(order.reference)),
  });
  return count;
}
