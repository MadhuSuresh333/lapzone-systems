import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ProductsBrowser } from "@/components/products-browser";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Home Goods",
  description:
    "Browse water purifiers, BLDC ceiling fans, brass kitchenware, and home care appliances in Chennai.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [productsRes, categoriesRes, authRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, categories(*), product_images(*)")
      .eq("is_active", true)
      .order("featured", { ascending: false }),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.auth.getUser(),
  ]);

  let wishlistIds: string[] = [];
  if (authRes.data.user) {
    const { data: wl } = await supabase
      .from("wishlist")
      .select("product_id")
      .eq("user_id", authRes.data.user.id);
    wishlistIds = (wl ?? []).map((row) => row.product_id as string);
  }

  return (
    <ProductsBrowser
      products={(productsRes.data as Product[] | null) ?? []}
      categories={(categoriesRes.data as Category[] | null) ?? []}
      initialQuery={sp.q || ""}
      initialWishlistIds={wishlistIds}
    />
  );
}
