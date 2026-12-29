import { describe, expect, it } from "vitest";
import { applyAction, RuleError } from "@/domain/transitions";
import { STEPS } from "@/domain/types";
import { makeOrder, TODAY } from "./helpers";

describe("moving", () => {
  it("only ever allows the next step", () => {
    STEPS.forEach((stage, from) => {
      STEPS.forEach((toStage, to) => {
        const move = () => applyAction(makeOrder({ stage }), { action: "move", toStage }, TODAY);
        if (to === from + 1) expect(move().changes.stage).toBe(toStage);
        else expect(move).toThrow(RuleError);
      });
    });
  });

  it("is refused while the order is on hold", () => {
    const held = makeOrder({ stage: "ON_HOLD", heldFrom: "RECEIVED" });
    expect(() => applyAction(held, { action: "move", toStage: "DOCS_CHECKED" }, TODAY)).toThrow("on hold");
  });
});

describe("holds", () => {
  it("returns to the stage it left, from every stage that can be held", () => {
    for (const stage of STEPS.filter((step) => step !== "DELIVERED")) {
      const order = makeOrder({ stage });
      const held = { ...order, ...applyAction(order, { action: "hold", reason: "Waiting" }, TODAY).changes };
      expect(held).toMatchObject({ stage: "ON_HOLD", heldFrom: stage, holdReason: "Waiting" });
      expect(applyAction(held, { action: "release" }, TODAY).changes).toEqual({
        stage,
        stageSince: TODAY,
        heldFrom: null,
        holdReason: null,
      });
    }
  });

  it("needs a real reason", () => {
    expect(() => applyAction(makeOrder(), { action: "hold", reason: "   " }, TODAY)).toThrow("reason");
  });

  it("can't hold a delivered order, hold twice, or release an order that isn't held", () => {
    const held = makeOrder({ stage: "ON_HOLD", heldFrom: "ISSUED" });
    const hold = { action: "hold", reason: "Waiting" } as const;
    expect(() => applyAction(makeOrder({ stage: "DELIVERED" }), hold, TODAY)).toThrow(RuleError);
    expect(() => applyAction(held, hold, TODAY)).toThrow(RuleError);
    expect(() => applyAction(makeOrder(), { action: "release" }, TODAY)).toThrow(RuleError);
  });
});
