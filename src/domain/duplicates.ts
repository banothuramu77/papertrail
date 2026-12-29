import type { Order } from "./types";

/**
 * Open orders from the same email, for the same service, received on the same day.
 * We only flag them: a person has to decide, because a customer may really want two.
 */
export function findDuplicates(orders: Order[]): Map<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const order of orders) {
    if (order.stage === "DELIVERED") continue;
    const key = [order.email, order.service, order.receivedOn].join("|");
    groups.set(key, [...(groups.get(key) ?? []), order.reference]);
  }

  const duplicates = new Map<string, string[]>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const reference of group) {
      duplicates.set(reference, group.filter((other) => other !== reference));
    }
  }
  return duplicates;
}
