import type { Metadata } from "next";
import { TrackForm } from "./TrackForm";

export const metadata: Metadata = { title: "Track your order | PaperTrail" };

export default function TrackPage() {
  return (
    <main className="narrow">
      <h1>Track your order</h1>
      <TrackForm />
    </main>
  );
}
