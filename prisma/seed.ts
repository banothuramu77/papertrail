import { readFileSync } from "node:fs";
import { DATABASE_URL } from "../src/config";
import { createDb } from "../src/server/db";
import { importOrders } from "../src/server/importOrders";

const db = createDb(DATABASE_URL);

if (process.argv.includes("--reset")) {
  await db.orderEvent.deleteMany();
  await db.order.deleteMany();
}

const rows = JSON.parse(readFileSync(new URL("../data/orders.json", import.meta.url), "utf8"));
console.log(`Sample data: ${await importOrders(db, rows)} orders added.`);
await db.$disconnect();
