import Link from "next/link";
import { getStatus, Listing, MatchWithCounterpart } from "../../../lib/actions";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const SLOT_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  full_day: "Full Day",
};

const TYPE_LABELS: Record<string, string> = {
  offering: "Offering",
  seeking: "Seeking",
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function pluralTicket(n: number): string {
  return n === 1 ? "1 ticket" : `${n} tickets`;
}

function ListingCard({
  label,
  listing,
  matches,
}: {
  label: string;
  listing: Listing;
  matches: MatchWithCounterpart[];
}) {
  const filled = listing.quantity - listing.quantity_remaining;
  const fullyMatched = listing.quantity_remaining === 0;

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-zinc-500">{label}</span>
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            fullyMatched
              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              : matches.length > 0
                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
          }`}
        >
          {fullyMatched
            ? "Fully Matched"
            : matches.length > 0
              ? `${filled}/${listing.quantity} Matched`
              : "Waiting"}
        </span>
      </div>

      <p className="text-sm text-zinc-500 mb-1">
        {TYPE_LABELS[listing.type]} &middot; {SLOT_LABELS[listing.slot]} slot
        &middot; {pluralTicket(listing.quantity)}
      </p>

      {matches.length > 0 ? (
        <div className="mt-4 space-y-3">
          {matches.map(({ match, counterpart }) => (
            <div
              key={match.id}
              className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-semibold">Match</p>
                <span className="text-xs text-zinc-500">
                  {pluralTicket(match.quantity)}
                </span>
              </div>
              <p className="text-sm">
                <span className="font-medium">{counterpart.name}</span>
              </p>
              {counterpart.email && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {counterpart.email}
                </p>
              )}
              {counterpart.phone && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {counterpart.phone}
                </p>
              )}
              <p className="text-xs text-zinc-500 mt-1">
                {TYPE_LABELS[counterpart.type]} &middot;{" "}
                {SLOT_LABELS[counterpart.slot]} slot
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-zinc-500">
          No match yet. Bookmark this page and check back later.
        </p>
      )}

      {!fullyMatched && matches.length > 0 && (
        <p className="mt-3 text-sm text-amber-600 dark:text-amber-400">
          Still waiting on {pluralTicket(listing.quantity_remaining)} more.
        </p>
      )}
    </div>
  );
}

export default async function StatusPage({
  params,
}: {
  params: Promise<{ accessToken: string }>;
}) {
  const { accessToken } = await params;
  const status = await getStatus(accessToken);

  if (!status) notFound();

  const { listing, event, matches, children } = status;

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <Link
        href="/"
        className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 mb-6 inline-block"
      >
        &larr; Home
      </Link>

      <h1 className="text-2xl font-bold tracking-tight mb-1">Your status</h1>
      <p className="text-zinc-500 mb-8">
        {event.name} &middot; {formatDate(event.date)}
      </p>

      <div className="space-y-4">
        <ListingCard
          label={
            listing.slot === "full_day" && children.length > 0
              ? `${SLOT_LABELS[children[0]?.listing.slot === "afternoon" ? "morning" : "afternoon"]} slot`
              : `${SLOT_LABELS[listing.slot]} slot`
          }
          listing={listing}
          matches={matches}
        />

        {children.map((child) => (
          <ListingCard
            key={child.listing.id}
            label={`${SLOT_LABELS[child.listing.slot]} slot (auto-created)`}
            listing={child.listing}
            matches={child.matches}
          />
        ))}
      </div>

      <div className="mt-8 p-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
        <p className="text-xs text-zinc-500">
          <span className="font-medium">Bookmark this page</span> to check your
          match status later. This is your unique link &mdash; don&apos;t share
          it publicly.
        </p>
      </div>
    </div>
  );
}
