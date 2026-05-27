import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const diagnostics: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    supabase_url_set: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabase_key_set: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    supabase_url_prefix: process.env.NEXT_PUBLIC_SUPABASE_URL?.slice(0, 30),
  };

  try {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await supabase
      .from("events")
      .select("id, name")
      .limit(3);
    diagnostics.supabase_query = error
      ? { error: error.message, code: error.code }
      : { ok: true, row_count: data?.length };
  } catch (e) {
    diagnostics.supabase_query = {
      error: e instanceof Error ? e.message : String(e),
    };
  }

  return NextResponse.json(diagnostics);
}
