import { z } from "zod";
import { today } from "@/server/clock";
import { db } from "@/server/db";
import { trackOrder } from "@/server/orders";

const body = z.object({ reference: z.string().max(50), email: z.string().max(320) });

/** POST rather than GET, so the customer's email doesn't end up in URLs or server logs. */
export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Enter your order reference and email." }, { status: 400 });
  }

  const view = await trackOrder(db, parsed.data.reference, parsed.data.email, today());
  if (!view) {
    return Response.json(
      { error: "We can't find an order with that reference and email. Check both and try again." },
      { status: 404 },
    );
  }
  return Response.json({ order: view });
}
