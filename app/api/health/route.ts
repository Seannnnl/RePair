import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

// Setup check (task 0.2): confirms the app can read from the database.
// Open /api/health in the browser. Also useful after deploying (task 0.5).
export async function GET() {
  try {
    const { count, error } = await getSupabase()
      .from("users")
      .select("*", { count: "exact", head: true });

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, database: "connected", users: count ?? 0 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}