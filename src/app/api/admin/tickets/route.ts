import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const updateTicketSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["received", "in_progress", "resolved"]).optional(),
  assignedTo: z.string().max(120).optional().nullable(),
});

const replyTicketSchema = z.object({
  ticketId: z.string().uuid(),
  message: z.string().trim().min(2).max(2000),
  status: z.enum(["received", "in_progress", "resolved"]).optional(),
});

export async function PATCH(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket update" }, { status: 400 });
  }

  const admin = createAdminClient();
  const patch: Record<string, string | null> = {};
  if (parsed.data.status) patch.status = parsed.data.status;
  if (parsed.data.assignedTo !== undefined) patch.assigned_to = parsed.data.assignedTo;

  const { data: ticket, error } = await admin
    .from("tickets")
    .update(patch)
    .eq("id", parsed.data.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ticket });
}

export async function POST(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = replyTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Reply message is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: msg, error } = await admin
    .from("ticket_messages")
    .insert({
      ticket_id: parsed.data.ticketId,
      sender_id: adminAuth.user.id,
      sender_role: "admin",
      sender_name: adminAuth.profile.full_name || "Lapzone Support Team",
      message: parsed.data.message,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (parsed.data.status) {
    await admin
      .from("tickets")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.ticketId);
  }

  return NextResponse.json({ message: msg }, { status: 201 });
}
