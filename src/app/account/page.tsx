import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { AccountClient } from "@/components/account-client";
import type { Booking, FeedbackItem, Product, Ticket } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your profile, wishlist, bookings, tickets, and notification settings.",
};

export default async function AccountPage() {
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user) {
    redirect("/login?next=/account");
  }

  const supabase = await createClient();

  const [wishlistRes, bookingsRes, ticketsRes, feedbackRes] = await Promise.all([
    supabase
      .from("wishlist")
      .select("product_id, products(*, categories(*), product_images(*))")
      .eq("user_id", user.id),
    supabase
      .from("bookings")
      .select("*, services(name, slug), products(name, slug)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("tickets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("feedback")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const wishlistProducts = (wishlistRes.data ?? [])
    .map((row) => (row as unknown as { products: Product | null }).products)
    .filter((p): p is Product => Boolean(p));

  return (
    <AccountClient
      email={user.email || ""}
      profile={profile}
      wishlistProducts={wishlistProducts}
      bookings={(bookingsRes.data as Booking[] | null) ?? []}
      tickets={(ticketsRes.data as Ticket[] | null) ?? []}
      feedbackList={(feedbackRes.data as FeedbackItem[] | null) ?? []}
    />
  );
}
