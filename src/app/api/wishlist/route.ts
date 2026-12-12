import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  productId: z.string().uuid(),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ productIds: [] });
  }

  const { data } = await supabase
    .from("wishlist")
    .select("product_id")
    .eq("user_id", user.id);

  return NextResponse.json({
    productIds: (data ?? []).map((row) => row.product_id as string),
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in to save items to your wishlist." },
      { status: 401 }
    );
  }

  const body = await request.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const { data: existing } = await supabase
    .from("wishlist")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", parsed.data.productId)
    .maybeSingle();

  if (existing) {
    await supabase.from("wishlist").delete().eq("id", existing.id);
    return NextResponse.json({ saved: false });
  }

  const { error } = await supabase.from("wishlist").insert({
    user_id: user.id,
    product_id: parsed.data.productId,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ saved: true });
}
