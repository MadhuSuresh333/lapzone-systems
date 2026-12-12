import { createClient } from "@/lib/supabase/server";
import { HomeClientView } from "@/components/home-sections";
import type { FeedbackItem, Product, ServiceItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();

  const [productsRes, servicesRes, testimonialsRes, authRes] = await Promise.all([
    supabase
      .from("products")
      .select("*, categories(*), product_images(*)")
      .eq("is_active", true)
      .order("featured", { ascending: false })
      .order("view_count", { ascending: false })
      .limit(6),
    supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("featured", { ascending: false })
      .limit(6),
    supabase
      .from("approved_testimonials")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6),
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
    <HomeClientView
      featuredProducts={(productsRes.data as Product[] | null) ?? []}
      featuredServices={(servicesRes.data as ServiceItem[] | null) ?? []}
      testimonials={(testimonialsRes.data as FeedbackItem[] | null) ?? []}
      wishlistIds={wishlistIds}
    />
  );
}
