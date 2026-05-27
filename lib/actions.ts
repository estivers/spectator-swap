"use server";

import { supabase } from "./supabase";

export type Event = {
  id: string;
  name: string;
  date: string;
  location: string;
};

export type Listing = {
  id: string;
  event_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  type: "offering" | "seeking";
  slot: "morning" | "afternoon" | "full_day";
  quantity: number;
  quantity_remaining: number;
  status: "waiting" | "matched";
  parent_listing: string | null;
  access_token: string;
  created_at: string;
};

export type Match = {
  id: string;
  offerer_listing_id: string;
  seeker_listing_id: string;
  quantity: number;
  created_at: string;
};

export type MatchResult = {
  total_matched: number;
  quantity_remaining: number;
  matches: Array<{
    name: string;
    email: string | null;
    phone: string | null;
    slot: string;
    type: string;
    quantity: number;
  }>;
};

export async function getEvents(): Promise<Event[]> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .gte("date", new Date().toISOString().split("T")[0])
    .order("date", { ascending: true });

  if (error) throw error;
  return data;
}

export async function getEvent(eventId: string): Promise<Event> {
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .single();

  if (error) throw error;
  return data;
}

export async function createListing(
  eventId: string,
  name: string,
  email: string | null,
  phone: string | null,
  type: "offering" | "seeking",
  slot: "morning" | "afternoon" | "full_day",
  quantity: number
): Promise<{ accessToken: string; matchResult: MatchResult }> {
  const { data: listing, error: insertError } = await supabase
    .from("listings")
    .insert({
      event_id: eventId,
      name,
      email: email || null,
      phone: phone || null,
      type,
      slot,
      quantity,
      quantity_remaining: quantity,
    })
    .select("id, access_token")
    .single();

  if (insertError) throw insertError;

  const { data: matchResult, error: matchError } = await supabase.rpc(
    "match_listing",
    { p_listing_id: listing.id }
  );

  if (matchError) throw matchError;

  return {
    accessToken: listing.access_token,
    matchResult: matchResult as MatchResult,
  };
}

export type MatchWithCounterpart = {
  match: Match;
  counterpart: Listing;
};

export type StatusResult = {
  listing: Listing;
  event: Event;
  matches: MatchWithCounterpart[];
  children: Array<{
    listing: Listing;
    matches: MatchWithCounterpart[];
  }>;
};

async function getMatchesForListing(
  listing: Listing
): Promise<MatchWithCounterpart[]> {
  const isOfferer = listing.type === "offering";
  const column = isOfferer ? "offerer_listing_id" : "seeker_listing_id";
  const counterpartColumn = isOfferer
    ? "seeker_listing_id"
    : "offerer_listing_id";

  const { data: matchRows } = await supabase
    .from("matches")
    .select("*")
    .eq(column, listing.id)
    .order("created_at", { ascending: true });

  if (!matchRows || matchRows.length === 0) return [];

  const counterpartIds = matchRows.map(
    (m: Match) => m[counterpartColumn as keyof Match] as string
  );
  const { data: counterparts } = await supabase
    .from("listings")
    .select("*")
    .in("id", counterpartIds);

  const counterpartMap = new Map(
    (counterparts || []).map((c: Listing) => [c.id, c])
  );

  return matchRows.map((m: Match) => ({
    match: m,
    counterpart: counterpartMap.get(
      m[counterpartColumn as keyof Match] as string
    )!,
  }));
}

export async function getStatus(
  accessToken: string
): Promise<StatusResult | null> {
  const { data: listing, error } = await supabase
    .from("listings")
    .select("*")
    .eq("access_token", accessToken)
    .single();

  if (error || !listing) return null;

  const { data: event } = await supabase
    .from("events")
    .select("*")
    .eq("id", listing.event_id)
    .single();

  if (!event) return null;

  const matches = await getMatchesForListing(listing);

  const { data: childListings } = await supabase
    .from("listings")
    .select("*")
    .eq("parent_listing", listing.id)
    .order("created_at", { ascending: true });

  const children: StatusResult["children"] = [];
  if (childListings) {
    for (const child of childListings) {
      const childMatches = await getMatchesForListing(child);
      children.push({ listing: child, matches: childMatches });
    }
  }

  return { listing, event, matches, children };
}
