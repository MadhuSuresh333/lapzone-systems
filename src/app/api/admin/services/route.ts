import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serviceAdminSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = serviceAdminSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid service fields" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const includedItems = d.includedItemsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const admin = createAdminClient();
  const { data: service, error } = await admin
    .from("services")
    .insert({
      name: d.name,
      name_ta: d.nameTa || null,
      slug: d.slug,
      summary: d.summary,
      description: d.description,
      starting_price_inr: d.startingPriceInr,
      duration_label: d.durationLabel,
      service_area: d.serviceArea,
      image_url: d.imageUrl || null,
      included_items: includedItems,
      featured: d.featured,
      is_active: d.isActive,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ service }, { status: 201 });
}

export async function PATCH(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = serviceAdminSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json(
      { error: parsed.success ? "Service ID required" : parsed.error.issues[0]?.message },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const includedItems = d.includedItemsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const admin = createAdminClient();
  const { data: service, error } = await admin
    .from("services")
    .update({
      name: d.name,
      name_ta: d.nameTa || null,
      slug: d.slug,
      summary: d.summary,
      description: d.description,
      starting_price_inr: d.startingPriceInr,
      duration_label: d.durationLabel,
      service_area: d.serviceArea,
      image_url: d.imageUrl || null,
      included_items: includedItems,
      featured: d.featured,
      is_active: d.isActive,
    })
    .eq("id", d.id!)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ service });
}

export async function DELETE(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Service ID required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("services").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
