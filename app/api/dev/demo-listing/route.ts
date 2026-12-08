import { NextResponse } from "next/server";
import { createListingAndMatch } from "@/lib/matching";
import { DEMO_USERS } from "@/lib/demo-users";

// DEV ONLY (task B3 check): creates Ben's demo laptop listing and runs
// matching, without needing the AI chat. Person C can also use it to get a
// real match to build Messages against.
//   curl -X POST http://localhost:3000/api/dev/demo-listing
// Run supabase/sql/004_seed_data.sql again to reset Aisha's request to open.
export async function POST() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Only available in development." }, { status: 404 });
  }

  const ben = DEMO_USERS[0];
  try {
    const result = await createListingAndMatch({
      assessmentId: null,
      giverId: ben.id,
      title: "Lenovo ThinkPad T480 (~2018)",
      description: "Turns on, battery OK, light scratches, charger included",
      category: "laptop",
      grade: "B",
      imageUrl: "",
      handoverPlace: "Tampines MRT exit A",
      handoverTown: "tampines",
      availability: "Weekday evenings",
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}