"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createListing } from "../../../lib/actions";

type Slot = "morning" | "afternoon" | "full_day";

const SLOT_LABELS: Record<Slot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  full_day: "Full Day",
};

export default function ListingForm({
  eventId,
  listingType,
}: {
  eventId: string;
  listingType: "offering" | "seeking";
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [slot, setSlot] = useState<Slot | "">("");
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasContact = email.trim() || phone.trim();

  const slotPrompt =
    listingType === "offering"
      ? "Which time slot is available?"
      : "Which time slot do you need?";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot || !hasContact) return;

    setSubmitting(true);
    setError(null);

    try {
      const result = await createListing(
        eventId,
        name.trim(),
        email.trim() || null,
        phone.trim() || null,
        listingType,
        slot,
        quantity
      );
      router.push(`/status/${result.accessToken}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="name" className="block text-sm font-medium mb-1.5">
          Your name
        </label>
        <input
          id="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="Jane Smith"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium mb-1.5">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="jane@example.com"
        />
      </div>

      <div>
        <label htmlFor="phone" className="block text-sm font-medium mb-1.5">
          Phone number
        </label>
        <input
          id="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="+1 555 123 4567"
        />
        {!hasContact && (
          <p className="text-xs text-zinc-500 mt-1.5">
            At least one of email or phone is required.
          </p>
        )}
      </div>

      <fieldset>
        <legend className="block text-sm font-medium mb-2">{slotPrompt}</legend>
        <div className="grid grid-cols-3 gap-3">
          {(Object.keys(SLOT_LABELS) as Slot[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlot(s)}
              className={`rounded-lg border px-4 py-3 text-sm font-medium transition-colors ${
                slot === s
                  ? "border-accent bg-accent/10 text-accent-dark dark:text-accent"
                  : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500"
              }`}
            >
              {SLOT_LABELS[s]}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="quantity" className="block text-sm font-medium mb-1.5">
          {listingType === "offering"
            ? "How many tickets are you offering?"
            : "How many tickets do you need?"}
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            className="h-10 w-10 rounded-lg border border-zinc-300 dark:border-zinc-700 text-lg font-medium transition-colors hover:border-zinc-400 disabled:opacity-30"
          >
            &minus;
          </button>
          <span className="w-8 text-center text-lg font-semibold tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className="h-10 w-10 rounded-lg border border-zinc-300 dark:border-zinc-700 text-lg font-medium transition-colors hover:border-zinc-400"
          >
            +
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting || !slot || !name.trim() || !hasContact}
        className="w-full rounded-lg bg-foreground text-background py-3 text-sm font-semibold transition-opacity disabled:opacity-40 hover:opacity-90"
      >
        {submitting ? "Submitting..." : "Find a match"}
      </button>
    </form>
  );
}
