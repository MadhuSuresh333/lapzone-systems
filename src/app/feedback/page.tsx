import type { Metadata } from "next";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { FeedbackClient } from "@/components/feedback-client";
import type { FeedbackItem, Product, ServiceItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Feedback",
  description: "Share your experience or read verified Chennai customer stories.",
};

export default async function FeedbackPage() {
  const supabase = await createClient();
  const [feedbackRes, productsRes, servicesRes, auth] = await Promise.all([
    supabase
      .from("approved_testimonials")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("products").select("id, name").eq("is_active", true).order("name"),
    supabase.from("services").select("id, name").eq("is_active", true).order("name"),
    getCurrentUserAndProfile(),
  ]);

  return (
    <FeedbackClient
      approvedFeedback={(feedbackRes.data as FeedbackItem[] | null) ?? []}
      products={(productsRes.data as Pick<Product, "id" | "name">[] | null) ?? []}
      services={(servicesRes.data as Pick<ServiceItem, "id" | "name">[] | null) ?? []}
      defaultName={auth.profile?.full_name || ""}
      defaultEmail={auth.user?.email || ""}
    />
  );
}
