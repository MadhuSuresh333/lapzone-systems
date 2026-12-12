import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ALLOWED_BUCKETS = new Set(["feedback-photos", "ticket-attachments"]);

export async function POST(request: Request) {
  const ip = await getClientIp();
  const rl = checkRateLimit(`upload:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload limit reached. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const bucket = String(formData.get("bucket") || "feedback-photos");

  if (!ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: "Invalid upload bucket" }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please select a file to upload" }, { status: 400 });
  }

  if (file.size > 4 * 1024 * 1024) {
    return NextResponse.json({ error: "File must be 4 MB or smaller" }, { status: 400 });
  }

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const filePath = `submissions/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const admin = createAdminClient();
  const { error } = await admin.storage.from(bucket).upload(filePath, buffer, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (bucket === "feedback-photos") {
    const { data } = admin.storage.from(bucket).getPublicUrl(filePath);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  }

  const { data: signed } = await admin.storage
    .from(bucket)
    .createSignedUrl(filePath, 60 * 60 * 24 * 30);

  return NextResponse.json({ url: signed?.signedUrl || filePath }, { status: 201 });
}
