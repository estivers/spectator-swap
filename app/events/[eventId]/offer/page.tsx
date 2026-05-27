import Link from "next/link";
import { getEvent } from "../../../../lib/actions";
import { notFound } from "next/navigation";
import ListingForm from "../listing-form";

export const dynamic = "force-dynamic";

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function OfferPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  let event;
  try {
    event = await getEvent(eventId);
  } catch {
    notFound();
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <Link
        href={`/events/${eventId}`}
        className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 mb-6 inline-block"
      >
        &larr; Back
      </Link>

      <h1 className="text-2xl font-bold tracking-tight mb-1">
        Share your ticket
      </h1>
      <p className="text-zinc-500 mb-8">
        {event.name} &middot; {formatDate(event.date)}
      </p>

      <ListingForm eventId={eventId} listingType="offering" />
    </div>
  );
}
