import { NextResponse } from "next/server";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ticketReplySchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = await getClientIp();
    const rl = checkRateLimit(`ticket-reply:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Please slow down before sending another message." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = ticketReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reply" },
        { status: 400 }
      );
    }

    const { user, profile } = await getCurrentUserAndProfile();
    const admin = createAdminClient();

    const { data: ticket } = await admin
      .from("tickets")
      .select("*")
      .ilike("ticket_ref", parsed.data.ticketRef)
      .single();

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const isAdmin = profile?.role === "admin";
    const isOwner = Boolean(user && ticket.user_id && ticket.user_id === user.id);
    const isEmailMatch = Boolean(
      parsed.data.customerEmail &&
        ticket.customer_email.toLowerCase() === parsed.data.customerEmail.toLowerCase()
    );

    if (!isAdmin && !isOwner && !isEmailMatch) {
      return NextResponse.json(
        { error: "Unauthorized to reply to this ticket" },
        { status: 403 }
      );
    }

    const senderRole = isAdmin ? "admin" : "customer";
    const senderName = isAdmin
      ? profile?.full_name || "Lapzone Support"
      : profile?.full_name || ticket.customer_name;

    const { data: message, error } = await admin
      .from("ticket_messages")
      .insert({
        ticket_id: ticket.id,
        sender_id: user?.id ?? null,
        sender_role: senderRole,
        sender_name: senderName,
        message: parsed.data.message,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to send reply" },
      { status: 500 }
    );
  }
}
