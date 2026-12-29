"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { OrderAction } from "@/domain/transitions";
import { STAGE_NAMES, type Step } from "@/domain/types";

const NAME_KEY = "papertrail-name";

type Props = { reference: string; onHold: boolean; next: Step | null };

export function OrderActions({ reference, onHold, next }: Props) {
  const router = useRouter();
  const [actor, setActor] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Read after the first render, because the server has no localStorage.
  useEffect(() => setActor(localStorage.getItem(NAME_KEY) ?? ""), []);

  async function submit(action: OrderAction) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(reference)}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...action, actor }),
      });
      if (response.ok) {
        localStorage.setItem(NAME_KEY, actor);
        setReason("");
      } else {
        const body = await response.json().catch(() => null);
        setError(body?.error ?? "Something went wrong. Try again.");
      }
      // Refresh after a rejection too: the order may have changed since this page loaded.
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <h2>Change this order</h2>
      <label>
        Your name
        <input value={actor} onChange={(event) => setActor(event.target.value)} maxLength={100} />
      </label>
      {onHold && (
        <button disabled={saving} onClick={() => submit({ action: "release" })}>
          Take off hold
        </button>
      )}
      {next && (
        <>
          <button disabled={saving} onClick={() => submit({ action: "move", toStage: next })}>
            Move to {STAGE_NAMES[next]}
          </button>
          <label>
            Reason for hold
            <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} />
          </label>
          <button className="secondary" disabled={saving} onClick={() => submit({ action: "hold", reason })}>
            Put on hold
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  );
}
