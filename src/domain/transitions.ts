import { STAGE_NAMES, STEPS, type Order, type Stage, type Step } from "./types";

/**
 * A move names its target stage instead of saying "next". If a button is clicked twice, the second
 * request asks for a stage the order is already in and is rejected, so a step can't be skipped.
 */
export type OrderAction =
  | { action: "move"; toStage: Step }
  | { action: "hold"; reason: string }
  | { action: "release" };

export type EventType = "MOVED" | "PUT_ON_HOLD" | "TAKEN_OFF_HOLD";

export type Transition = {
  type: EventType;
  reason: string | null;
  changes: Pick<Order, "stage" | "stageSince" | "heldFrom" | "holdReason">;
};

/** Thrown when an action breaks a business rule. The message is safe to show to the team. */
export class RuleError extends Error {}

export function nextStep(stage: Stage): Step | null {
  const index = STEPS.findIndex((step) => step === stage);
  return index === -1 ? null : (STEPS[index + 1] ?? null);
}

/** Every rule about how an order may change lives here. */
export function applyAction(order: Order, input: OrderAction, today: string): Transition {
  switch (input.action) {
    case "move": {
      if (order.stage === "ON_HOLD") {
        throw new RuleError("This order is on hold. Take it off hold before moving it.");
      }
      const next = nextStep(order.stage);
      if (!next) throw new RuleError("This order is already delivered.");
      if (input.toStage !== next) {
        throw new RuleError(
          `This order is at "${STAGE_NAMES[order.stage]}", so it can only move to "${STAGE_NAMES[next]}".`,
        );
      }
      return {
        type: "MOVED",
        reason: null,
        changes: { stage: next, stageSince: today, heldFrom: null, holdReason: null },
      };
    }
    case "hold": {
      if (order.stage === "DELIVERED") throw new RuleError("A delivered order can't go on hold.");
      if (order.stage === "ON_HOLD") throw new RuleError("This order is already on hold.");
      const reason = input.reason.trim();
      if (!reason) throw new RuleError("A reason is required to put an order on hold.");
      return {
        type: "PUT_ON_HOLD",
        reason,
        changes: { stage: "ON_HOLD", stageSince: today, heldFrom: order.stage, holdReason: reason },
      };
    }
    case "release": {
      if (order.stage !== "ON_HOLD" || !order.heldFrom) {
        throw new RuleError("This order isn't on hold.");
      }
      return {
        type: "TAKEN_OFF_HOLD",
        reason: null,
        changes: { stage: order.heldFrom, stageSince: today, heldFrom: null, holdReason: null },
      };
    }
  }
}
