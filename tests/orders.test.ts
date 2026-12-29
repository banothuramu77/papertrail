import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import sampleOrders from "../data/orders.json";
import { findDuplicates } from "@/domain/duplicates";
import { timingOf } from "@/domain/timing";
import type { PrismaClient } from "@/generated/prisma/client";
import { createDb } from "@/server/db";
import { importOrders } from "@/server/importOrders";
import { changeOrder, trackOrder } from "@/server/orders";
import { TODAY } from "./helpers";

const clock = { today: TODAY, now: new Date("2027-01-11T09:00:00+05:30") };
let folder: string;
let db: PrismaClient;

// Each test gets its own database file, built from the same migrations the app uses.
beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "papertrail-"));
  db = createDb(`file:${path.join(folder, "test.db")}`);
  for (const entry of readdirSync("prisma/migrations", { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const sql = readFileSync(path.join("prisma/migrations", entry.name, "migration.sql"), "utf8");
    for (const statement of sql.split(";").filter((part) => part.trim())) {
      await db.$executeRawUnsafe(statement);
    }
  }
  await importOrders(db, sampleOrders);
});

afterEach(async () => {
  await db.$disconnect();
  rmSync(folder, { recursive: true, force: true });
});

describe("sample data", () => {
  it("gives the expected late and at-risk orders on 11 January 2027", async () => {
    const orders = await db.order.findMany({ orderBy: { reference: "asc" } });
    const withTiming = (timing: string) =>
      orders.filter((order) => timingOf(order, TODAY) === timing).map((order) => order.reference);
    expect(withTiming("LATE")).toEqual(["PT-1001", "PT-1009", "PT-1010", "PT-1012"]);
    expect(withTiming("AT_RISK")).toEqual(["PT-1002", "PT-1003", "PT-1007", "PT-1008"]);
    expect(withTiming("ON_TRACK")).toEqual(["PT-1004", "PT-1006", "PT-1011"]);
  });

  it("flags the two matching orders and nothing else", async () => {
    const duplicates = findDuplicates(await db.order.findMany());
    expect([...duplicates.keys()].sort()).toEqual(["PT-1007", "PT-1008"]);
  });

  it("can be loaded again without undoing changes", async () => {
    await changeOrder(db, "PT-1001", { action: "move", toStage: "ISSUED" }, "Ravi", clock);
    expect(await importOrders(db, sampleOrders)).toBe(0);
    expect((await db.order.findUniqueOrThrow({ where: { reference: "PT-1001" } })).stage).toBe("ISSUED");
  });
});

describe("changing an order", () => {
  it("saves the change and records who, what, when and why", async () => {
    await changeOrder(db, "PT-1001", { action: "hold", reason: "Fee unpaid" }, "Ravi", clock);
    expect(await db.orderEvent.findMany()).toMatchObject([
      {
        orderReference: "PT-1001",
        type: "PUT_ON_HOLD",
        fromStage: "SUBMITTED",
        toStage: "ON_HOLD",
        reason: "Fee unpaid",
        actor: "Ravi",
        at: clock.now,
      },
    ]);
  });

  it("moves one step only when the same request arrives twice at once", async () => {
    const move = () => changeOrder(db, "PT-1001", { action: "move", toStage: "ISSUED" }, "Ravi", clock);
    const results = await Promise.allSettled([move(), move()]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await db.orderEvent.count()).toBe(1);
  });

  it("changes nothing when a rule is broken", async () => {
    await expect(
      changeOrder(db, "PT-1001", { action: "move", toStage: "DELIVERED" }, "Ravi", clock),
    ).rejects.toThrow("can only move");
    expect(await db.orderEvent.count()).toBe(0);
  });
});

describe("customer status", () => {
  it("ignores capitals and spaces in what the customer types and in the stored email", async () => {
    expect(await trackOrder(db, " pt-1003 ", "MEI.tanaka@example.com ", TODAY)).toMatchObject({
      reference: "PT-1003",
    });
  });

  it("gives the same answer for a wrong email and an unknown reference", async () => {
    expect(await trackOrder(db, "PT-1003", "asha.menon@example.com", TODAY)).toBeNull();
    expect(await trackOrder(db, "PT-9999", "asha.menon@example.com", TODAY)).toBeNull();
  });

  it("never exposes the internal hold reason", async () => {
    const view = await trackOrder(db, "PT-1004", "lucas.pereira@example.com", TODAY);
    expect(view?.paused).toBe(true);
    expect(JSON.stringify(view)).not.toContain("Passport");
  });

  it("is honest when an order is late", async () => {
    const view = await trackOrder(db, "PT-1001", "asha.menon@example.com", TODAY);
    expect(view?.dateNote).toContain("running late");
  });
});
