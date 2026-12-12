import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { bookingSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendBookingEmails } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const ip = await getClientIp();
    const rl = checkRateLimit(`booking:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking details" },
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

    let itemName = "General Sales & Service Enquiry";
    if (data.serviceId) {
      const { data: svc } = await admin
        .from("services")
        .select("name")
        .eq("id", data.serviceId)
        .single();
      if (svc?.name) itemName = svc.name;
    } else if (data.productId) {
      const { data: prod } = await admin
        .from("products")
        .select("name")
        .eq("id", data.productId)
        .single();
      if (prod?.name) itemName = prod.name;
    }

    const { data: booking, error } = await admin
      .from("bookings")
      .insert({
        booking_ref: "",
        service_id: data.serviceId || null,
        product_id: data.productId || null,
        user_id: user?.id ?? null,
        request_type: data.requestType,
        customer_name: data.customerName,
        phone: data.phone,
        email: data.email,
        address_area: data.addressArea,
        preferred_date: data.preferredDate || null,
        time_slot: data.timeSlot || null,
        quantity: data.quantity,
        notes: data.notes || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !booking) {
      return NextResponse.json(
        { error: error?.message || "Could not create booking" },
        { status: 500 }
      );
    }

    await sendBookingEmails({
      bookingRef: booking.booking_ref,
      customerName: data.customerName,
      customerEmail: data.email,
      phone: data.phone,
      addressArea: data.addressArea,
      itemName,
      preferredDate: data.preferredDate,
      timeSlot: data.timeSlot,
      requestType: data.requestType,
      notes: data.notes,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
