import type { Order } from "@/domain/types";

export const TODAY = "2027-01-11";

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    reference: "PT-1",
    customerName: "Test Customer",
    email: "test@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-08",
    stage: "RECEIVED",
    stageSince: "2027-01-08",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    ...overrides,
  };
}
