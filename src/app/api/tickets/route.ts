import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ticketLookupSchema, ticketSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendTicketEmails } from "@/lib/email";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref")?.trim() || "";
    const email = searchParams.get("email")?.trim() || "";

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const admin = createAdminClient();

    if (ref && user && !email) {
      const { data: ticket } = await admin
        .from("tickets")
        .select("*")
        .ilike("ticket_ref", ref)
        .eq("user_id", user.id)
        .single();

      if (!ticket) {
        return NextResponse.json({ error: "Ticket not found for your account" }, { status: 404 });
      }
      const { data: messages } = await admin
        .from("ticket_messages")
        .select("*")
        .eq("ticket_id", ticket.id)
        .order("created_at", { ascending: true });

      return NextResponse.json({ ticket, messages: messages ?? [] });
    }

    const parsed = ticketLookupSchema.safeParse({ ticketRef: ref, email });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Provide both ticket reference and email" },
        { status: 400 }
      );
    }

    const { data: ticket } = await admin
      .from("tickets")
      .select("*")
      .ilike("ticket_ref", parsed.data.ticketRef)
      .ilike("customer_email", parsed.data.email)
      .single();

    if (!ticket) {
      return NextResponse.json(
        { error: "No matching ticket found for that reference and email." },
        { status: 404 }
      );
    }

    const { data: messages } = await admin
      .from("ticket_messages")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: true });

    return NextResponse.json({ ticket, messages: messages ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const ip = await getClientIp();
    const rl = checkRateLimit(`ticket:${ip}`, 6, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many support requests. Please wait a minute before trying again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = ticketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid ticket fields" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.website && data.website.length > 0) {
      return NextResponse.json({ error: "Spam check failed" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const admin = createAdminClient();
    const { data: ticket, error } = await admin
      .from("tickets")
      .insert({
        ticket_ref: "",
        user_id: user?.id ?? null,
        customer_name: data.customerName,
        customer_email: data.customerEmail,
        customer_phone: data.customerPhone || null,
        ticket_type: data.ticketType,
        related_ref: data.relatedRef || null,
        subject: data.subject,
        details: data.details,
        attachment_url: data.attachmentUrl || null,
        status: "received",
      })
      .select("*")
      .single();

    if (error || !ticket) {
      return NextResponse.json(
        { error: error?.message || "Failed to create support ticket" },
        { status: 500 }
      );
    }

    await admin.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_id: user?.id ?? null,
      sender_role: "customer",
      sender_name: data.customerName,
      message: data.details,
    });

    await sendTicketEmails({
      ticketRef: ticket.ticket_ref,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      subject: data.subject,
      ticketType: data.ticketType,
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
