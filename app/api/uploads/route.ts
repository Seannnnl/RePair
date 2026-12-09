import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

// POST /api/uploads  (multipart form: file)  →  { url }
// Saves a device photo to Supabase Storage (public bucket "device-photos")
// and returns its public URL. Creates the bucket the first time.
// The browser shrinks photos before sending, so they're small.

const BUCKET = "device-photos";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No photo received." }, { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: "Please send a JPEG, PNG or WebP photo." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is too big (max 5 MB)." }, { status: 400 });

  try {
    const storage = getSupabase().storage;
    const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const upload = () => storage.from(BUCKET).upload(path, bytes, { contentType: file.type });

    let { error } = await upload();
    if (error && /bucket not found/i.test(error.message)) {
      const created = await storage.createBucket(BUCKET, { public: true });
      if (created.error && !/already exists/i.test(created.error.message)) throw created.error;
      ({ error } = await upload());
    }
    if (error) throw error;

    const { data } = storage.from(BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Photo upload failed:", message);
    return NextResponse.json({ error: "Couldn't upload the photo." }, { status: 500 });
  }
}
