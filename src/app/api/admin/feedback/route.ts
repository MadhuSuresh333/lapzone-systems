import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const moderateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]),
});

export async function PATCH(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = moderateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation request" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feedback")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ feedback: data });
}
