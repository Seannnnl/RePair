import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

// POST /api/users  { name }  →  { user: { id, name } }   (SPEC §8, §10)
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (name.length < 1 || name.length > 40) {
    return NextResponse.json(
      { error: "Please enter a name between 1 and 40 characters." },
      { status: 400 },
    );
  }

  try {
    const { data, error } = await getSupabase()
      .from("users")
      .insert({ name })
      .select("id, name")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ user: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}