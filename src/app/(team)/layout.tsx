import Link from "next/link";
import type { ReactNode } from "react";
import { DAILY_CAPACITY } from "@/config";
import { formatDate } from "@/components/format";
import { today } from "@/server/clock";

// These pages read the database, so render them on every request.
export const dynamic = "force-dynamic";

export default function TeamLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bar">
        <strong>PaperTrail</strong>
        <nav>
          <Link href="/">Orders</Link>
          <Link href="/today">Today&apos;s {DAILY_CAPACITY}</Link>
          <Link href="/track">Customer page</Link>
        </nav>
        <span className="muted">Today is {formatDate(today())}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
