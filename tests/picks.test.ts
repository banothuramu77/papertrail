import { expect, it } from "vitest";
import { pickForToday } from "@/domain/picks";
import { makeOrder, TODAY } from "./helpers";

const references = (picks: { order: { reference: string } }[]) => picks.map((pick) => pick.order.reference);

it("puts the order with more steps left first when the deadline is the same", () => {
  const issued = makeOrder({ reference: "ISSUED", stage: "ISSUED" });
  const received = makeOrder({ reference: "RECEIVED", stage: "RECEIVED" });
  expect(references(pickForToday([issued, received], TODAY, 10).picks)).toEqual(["RECEIVED", "ISSUED"]);
});

it("uses the customer's date when it is sooner than ours, and ignores it when it is later", () => {
  const sooner = pickForToday([makeOrder({ neededBy: "2027-01-14" })], TODAY, 10).picks[0]!;
  const later = pickForToday([makeOrder({ neededBy: "2027-02-14" })], TODAY, 10).picks[0]!;
  expect(sooner).toMatchObject({ deadline: "2027-01-14", deadlineIsCustomers: true });
  expect(later).toMatchObject({ deadline: "2027-01-22", deadlineIsCustomers: false });
});

it("stops at capacity, skips delivered orders, and lists held ones separately", () => {
  const orders = [
    makeOrder({ reference: "A" }),
    makeOrder({ reference: "B" }),
    makeOrder({ reference: "HELD", stage: "ON_HOLD", heldFrom: "RECEIVED", receivedOn: "2026-12-01" }),
    makeOrder({ reference: "DONE", stage: "DELIVERED" }),
  ];
  const result = pickForToday(orders, TODAY, 1);
  expect(references(result.picks)).toEqual(["A"]);
  expect(result.leftOut).toBe(1);
  expect(references(result.onHold)).toEqual(["HELD"]);
});
