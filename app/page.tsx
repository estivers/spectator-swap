import Link from "next/link";
import { getEvents, Event } from "../lib/actions";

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

export default async function HomePage() {
  let events: Event[] = [];
  let error: string | null = null;

  try {
    events = await getEvents();
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load events";
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold tracking-tight mb-3">
          Spectator Swap
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto">
          Only using your spectator ticket for part of the day? Share the rest
          with someone who needs it.
        </p>
      </div>

      {error ? (
        <div className="border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/10 rounded-xl p-6 text-center">
          <p className="text-red-700 dark:text-red-400 font-medium mb-1">
            Unable to load events
          </p>
          <p className="text-sm text-red-600 dark:text-red-500">{error}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {events.length === 0 ? (
            <p className="text-center text-zinc-500 py-8">
              No upcoming events at the moment. Check back soon.
            </p>
          ) : (
            events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="block border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 hover:border-accent transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold">{event.name}</h2>
                    <p className="text-zinc-500 mt-1">
                      {formatDate(event.date)} &middot; {event.location}
                    </p>
                  </div>
                  <span className="text-zinc-400 text-2xl">&rarr;</span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      <div className="mt-12 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
        <h2 className="font-semibold mb-2">How it works</h2>
        <ol className="list-decimal list-inside space-y-2 text-zinc-600 dark:text-zinc-400">
          <li>Pick an event you have a ticket for (or want a ticket to)</li>
          <li>
            Tell us which time slot you&apos;re offering or looking for &mdash;
            morning, afternoon, or full day
          </li>
          <li>
            If there&apos;s a match, you&apos;ll see each other&apos;s contact
            info right away
          </li>
          <li>
            No match yet? Bookmark your status page and check back later
          </li>
        </ol>
      </div>
    </div>
  );
}
