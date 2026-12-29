"use client";

import { useState, type FormEvent } from "react";
import { CUSTOMER_STEP_NAMES, type CustomerView } from "@/domain/customerView";
import { STEPS } from "@/domain/types";

export function TrackForm() {
  const [order, setOrder] = useState<CustomerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const body = await response.json();
      if (response.ok) setOrder(body.order);
      else setError(body.error);
    } catch {
      setError("Something went wrong. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form className="panel" onSubmit={submit}>
        <label>
          Order reference
          <input name="reference" placeholder="PT-1234" required maxLength={50} />
        </label>
        <label>
          Email you ordered with
          <input name="email" type="email" autoComplete="email" required maxLength={320} />
        </label>
        <button disabled={loading}>{loading ? "Checking…" : "See my order"}</button>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </form>

      {order && (
        <section aria-live="polite">
          <p className="muted">
            {order.reference}, {order.service}
          </p>
          <h2>{order.headline}</h2>
          <p>{order.detail}</p>
          {order.dateNote && <p>{order.dateNote}</p>}
          <ol className="steps">
            {STEPS.map((step, index) => (
              <li key={step} className={index < order.stepsDone ? "done" : undefined}>
                {index < order.stepsDone ? "✓" : "○"} {CUSTOMER_STEP_NAMES[step]}
                {order.paused && index === order.stepsDone - 1 && " (paused here)"}
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
