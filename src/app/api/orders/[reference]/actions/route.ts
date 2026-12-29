import { z } from "zod";
import { RuleError } from "@/domain/transitions";
import { STEPS } from "@/domain/types";
import { now, today } from "@/server/clock";
import { db } from "@/server/db";
import { changeOrder, NotFoundError } from "@/server/orders";

const actor = z.string("Enter your name.").trim().min(1, "Enter your name.").max(100);

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("move"), toStage: z.enum(STEPS), actor }),
  z.object({
    action: z.literal("hold"),
    reason: z
      .string("A reason is required to put an order on hold.")
      .trim()
      .min(1, "A reason is required to put an order on hold.")
      .max(500),
    actor,
  }),
  z.object({ action: z.literal("release"), actor }),
]);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const { actor, ...action } = parsed.data;
  const { reference } = await params;
  try {
    const order = await changeOrder(db, reference, action, actor, { today: today(), now: now() });
    return Response.json({ order });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof RuleError) {
      return Response.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
