import { dueDate } from "./timing";
import { SERVICE_NAMES, STEPS, type Order, type Step } from "./types";

/**
 * Everything the customer page receives. It is built field by field, so a column added to Order
 * later can't leak by accident. Left out on purpose: the hold reason (free text written for
 * colleagues), staff names, history, and other people's details.
 */
export type CustomerView = {
  reference: string;
  service: string;
  headline: string;
  detail: string;
  dateNote: string | null;
  stepsDone: number;
  paused: boolean;
};

const WORDING: Record<Step, { headline: string; detail: string }> = {
  RECEIVED: {
    headline: "We have your order",
    detail: "Next, we'll check your documents.",
  },
  DOCS_CHECKED: {
    headline: "We've checked your documents",
    detail: "Next, we'll submit your application.",
  },
  SUBMITTED: {
    headline: "We've submitted your application",
    detail: "We're waiting for your document to be issued.",
  },
  ISSUED: {
    headline: "Your document has been issued",
    detail: "Next, we'll get it to you.",
  },
  DELIVERED: {
    headline: "Your order has been delivered",
    detail: "There's nothing more you need to do.",
  },
};

export const CUSTOMER_STEP_NAMES: Record<Step, string> = {
  RECEIVED: "Order received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Application submitted",
  ISSUED: "Document issued",
  DELIVERED: "Delivered",
};

export function formatLongDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function toCustomerView(order: Order, today: string): CustomerView {
  const paused = order.stage === "ON_HOLD";
  const step = (paused ? order.heldFrom : order.stage) as Step;
  const due = dueDate(order);

  let dateNote: string | null;
  if (order.stage === "DELIVERED") {
    dateNote = `Delivered on ${formatLongDate(order.stageSince)}.`;
  } else if (due < today) {
    dateNote = `We aimed to deliver this by ${formatLongDate(due)} and we're running late. We're sorry.`;
  } else if (paused) {
    dateNote = `We were aiming for ${formatLongDate(due)}, but the pause may change that.`;
  } else {
    dateNote = `We aim to deliver it by ${formatLongDate(due)}.`;
  }

  return {
    reference: order.reference,
    service: SERVICE_NAMES[order.service],
    ...(paused
      ? {
          headline: "Your order is paused",
          detail: `Something needs sorting out before we can carry on. Contact us and quote ${order.reference} to find out what's needed.`,
        }
      : WORDING[step]),
    dateNote,
    stepsDone: STEPS.indexOf(step) + 1,
    paused,
  };
}
