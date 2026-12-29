import { describe, expect, it } from "vitest";
import { dueDate, timingOf } from "@/domain/timing";
import { workingDaysBetween } from "@/domain/workingDays";
import { makeOrder, TODAY } from "./helpers";

describe("due dates", () => {
  it.each([
    ["starts counting the day after a weekday", "2027-01-05", "2027-01-08"],
    ["skips the weekend", "2027-01-07", "2027-01-12"],
    ["counts from Monday when received on a Friday", "2027-01-08", "2027-01-13"],
    ["counts from Monday when received on a Saturday", "2027-01-02", "2027-01-06"],
    ["counts from Monday when received on a Sunday", "2027-01-03", "2027-01-06"],
  ])("%s", (_name, receivedOn, expected) => {
    expect(dueDate({ service: "FINGERPRINT", receivedOn })).toBe(expected);
  });

  it("uses each service's own target", () => {
    expect(dueDate({ service: "APOSTILLE", receivedOn: "2026-12-31" })).toBe("2027-01-11");
    expect(dueDate({ service: "POLICE_CERT", receivedOn: "2027-01-08" })).toBe("2027-01-22");
  });
});

describe("late and at risk", () => {
  // Fingerprinting, received so that the due date falls on the day named.
  it.each([
    ["due last working day", "2027-01-05", "LATE"],
    ["due today", "2027-01-06", "AT_RISK"],
    ["due in 2 working days", "2027-01-08", "AT_RISK"],
    ["due in 3 working days", "2027-01-11", "ON_TRACK"],
  ])("%s", (_name, receivedOn, expected) => {
    expect(timingOf(makeOrder({ service: "FINGERPRINT", receivedOn }), TODAY)).toBe(expected);
  });

  it("looks past the weekend: on a Friday, an order due on Tuesday is at risk", () => {
    const order = makeOrder({ service: "FINGERPRINT", receivedOn: "2027-01-07" }); // due Tue 12 Jan
    expect(timingOf(order, "2027-01-08")).toBe("AT_RISK");
  });

  it("never marks a delivered order late, but does mark one on hold", () => {
    const old = { receivedOn: "2026-12-01" };
    expect(timingOf(makeOrder({ ...old, stage: "DELIVERED" }), TODAY)).toBe("DELIVERED");
    expect(timingOf(makeOrder({ ...old, stage: "ON_HOLD", heldFrom: "RECEIVED" }), TODAY)).toBe("LATE");
  });
});

it("counts working days in both directions", () => {
  expect(workingDaysBetween("2027-01-08", "2027-01-11")).toBe(1);
  expect(workingDaysBetween("2027-01-11", "2027-01-08")).toBe(-1);
  expect(workingDaysBetween(TODAY, TODAY)).toBe(0);
});
