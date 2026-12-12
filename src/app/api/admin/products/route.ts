import { NextResponse } from "next/server";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { productAdminSchema } from "@/lib/validators";
import { sendBackInStockEmails } from "@/lib/email";

export async function POST(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = productAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let specs: Record<string, string> = {};
    try {
      specs = d.specsJson ? JSON.parse(d.specsJson) : {};
    } catch {
      return NextResponse.json({ error: "Specs must be valid JSON" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: product, error } = await admin
      .from("products")
      .insert({
        category_id: d.categoryId || null,
        sku: d.sku,
        name: d.name,
        name_ta: d.nameTa || null,
        slug: d.slug,
        short_description: d.shortDescription,
        description: d.description,
        price_inr: d.priceInr,
        compare_at_inr: d.compareAtInr ?? null,
        stock: d.stock,
        low_stock_threshold: d.lowStockThreshold,
        ship_estimate: d.shipEstimate,
        warranty: d.warranty || null,
        featured: d.featured,
        is_active: d.isActive,
        specs,
      })
      .select("*")
      .single();

    if (error || !product) {
      return NextResponse.json({ error: error?.message || "Insert failed" }, { status: 500 });
    }

    if (d.imageUrl) {
      await admin.from("product_images").insert({
        product_id: product.id,
        url: d.imageUrl,
        alt_text: d.name,
        sort_order: 0,
        is_primary: true,
      });
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const admin = createAdminClient();

    // Quick stock-only update support
    if (body.quickStockUpdate && typeof body.id === "string" && typeof body.stock === "number") {
      const nextStock = Math.max(0, Math.floor(body.stock));
      const { data: existing } = await admin
        .from("products")
        .select("id, name, slug, price_inr, stock")
        .eq("id", body.id)
        .single();

      if (!existing) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }

      const { data: updated, error } = await admin
        .from("products")
        .update({ stock: nextStock })
        .eq("id", body.id)
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      let notified = 0;
      if (existing.stock === 0 && nextStock > 0) {
        notified = await triggerBackInStockAlerts(admin, {
          id: existing.id,
          name: existing.name,
          slug: existing.slug,
          priceInr: existing.price_inr,
        });
      }

      return NextResponse.json({ product: updated, notified });
    }

    const parsed = productAdminSchema.safeParse(body);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        { error: parsed.success ? "Product ID required" : parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data: existing } = await admin
      .from("products")
      .select("stock")
      .eq("id", d.id!)
      .single();

    let specs: Record<string, string> = {};
    try {
      specs = d.specsJson ? JSON.parse(d.specsJson) : {};
    } catch {
      return NextResponse.json({ error: "Specs must be valid JSON" }, { status: 400 });
    }

    const { data: product, error } = await admin
      .from("products")
      .update({
        category_id: d.categoryId || null,
        sku: d.sku,
        name: d.name,
        name_ta: d.nameTa || null,
        slug: d.slug,
        short_description: d.shortDescription,
        description: d.description,
        price_inr: d.priceInr,
        compare_at_inr: d.compareAtInr ?? null,
        stock: d.stock,
        low_stock_threshold: d.lowStockThreshold,
        ship_estimate: d.shipEstimate,
        warranty: d.warranty || null,
        featured: d.featured,
        is_active: d.isActive,
        specs,
      })
      .eq("id", d.id!)
      .select("*")
      .single();

    if (error || !product) {
      return NextResponse.json({ error: error?.message || "Update failed" }, { status: 500 });
    }

    if (d.imageUrl) {
      const { data: existingImg } = await admin
        .from("product_images")
        .select("id")
        .eq("product_id", product.id)
        .eq("is_primary", true)
        .maybeSingle();

      if (existingImg) {
        await admin
          .from("product_images")
          .update({ url: d.imageUrl, alt_text: d.name })
          .eq("id", existingImg.id);
      } else {
        await admin.from("product_images").insert({
          product_id: product.id,
          url: d.imageUrl,
          alt_text: d.name,
          sort_order: 0,
          is_primary: true,
        });
      }
    }

    let notified = 0;
    if (existing && existing.stock === 0 && d.stock > 0) {
      notified = await triggerBackInStockAlerts(admin, {
        id: product.id,
        name: product.name,
        slug: product.slug,
        priceInr: product.price_inr,
      });
    }

    return NextResponse.json({ product, notified });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Product ID required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("products").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ deleted: true });
}

async function triggerBackInStockAlerts(
  admin: ReturnType<typeof createAdminClient>,
  product: { id: string; name: string; slug: string; priceInr: number }
) {
  const { data: requests } = await admin
    .from("notify_requests")
    .select("id, email")
    .eq("product_id", product.id)
    .eq("status", "pending");

  if (!requests || requests.length === 0) return 0;

  const recipients = requests.map((r) => r.email as string);
  await sendBackInStockEmails({
    productName: product.name,
    productSlug: product.slug,
    priceInr: product.priceInr,
    recipients,
  });

  await admin
    .from("notify_requests")
    .update({ status: "sent", notified_at: new Date().toISOString() })
    .in(
      "id",
      requests.map((r) => r.id)
    );

  return recipients.length;
}
