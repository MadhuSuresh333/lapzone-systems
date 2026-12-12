import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function escapeCsv(val: unknown): string {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const admin = createAdminClient();

  if (type === "tickets") {
    const { data, error } = await admin
      .from("tickets")
      .select("ticket_ref, customer_name, customer_email, customer_phone, ticket_type, related_ref, subject, status, assigned_to, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const headers = [
      "ticket_ref",
      "customer_name",
      "customer_email",
      "customer_phone",
      "ticket_type",
      "related_ref",
      "subject",
      "status",
      "assigned_to",
      "created_at",
    ];
    const rows = (data ?? []).map((row) =>
      headers.map((h) => escapeCsv((row as Record<string, unknown>)[h])).join(",")
    );
    const csv = [headers.join(","), ...rows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="lapzone-tickets-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (type === "bookings") {
    const { data, error } = await admin
      .from("bookings")
      .select("booking_ref, request_type, customer_name, phone, email, address_area, preferred_date, time_slot, quantity, status, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const headers = [
      "booking_ref",
      "request_type",
      "customer_name",
      "phone",
      "email",
      "address_area",
      "preferred_date",
      "time_slot",
      "quantity",
      "status",
      "created_at",
    ];
    const rows = (data ?? []).map((row) =>
      headers.map((h) => escapeCsv((row as Record<string, unknown>)[h])).join(",")
    );
    const csv = [headers.join(","), ...rows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="lapzone-bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ error: "Specify ?type=tickets or ?type=bookings" }, { status: 400 });
}
