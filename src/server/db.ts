import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { DATABASE_URL } from "@/config";
import { PrismaClient } from "@/generated/prisma/client";

export function createDb(url: string): PrismaClient {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

// Next.js reloads modules in development. Keep one client instead of opening a new one each time.
const globalForDb = globalThis as unknown as { db?: PrismaClient };
export const db = (globalForDb.db ??= createDb(DATABASE_URL));
