import Link from "next/link";
import { getEvent } from "../../../lib/actions";
import { notFound } from "next/navigation";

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

export default async function EventPage({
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
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link
        href="/"
        className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 mb-6 inline-block"
      >
        &larr; All events
      </Link>

      <h1 className="text-3xl font-bold tracking-tight mb-1">{event.name}</h1>
      <p className="text-zinc-500 mb-10">
        {formatDate(event.date)} &middot; {event.location}
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href={`/events/${eventId}/offer`}
          className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center hover:border-accent transition-colors"
        >
          <div className="text-3xl mb-3">🎟️</div>
          <h2 className="text-xl font-semibold mb-2">I have a ticket</h2>
          <p className="text-sm text-zinc-500">
            I&apos;m not using my ticket for part (or all) of the day and want
            to share it
          </p>
        </Link>

        <Link
          href={`/events/${eventId}/seek`}
          className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 text-center hover:border-accent transition-colors"
        >
          <div className="text-3xl mb-3">🔍</div>
          <h2 className="text-xl font-semibold mb-2">I need a ticket</h2>
          <p className="text-sm text-zinc-500">
            I&apos;m looking for a spectator ticket for part (or all) of the day
          </p>
        </Link>
      </div>
    </div>
  );
}
