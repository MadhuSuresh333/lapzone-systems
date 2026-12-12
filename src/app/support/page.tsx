import type { Metadata } from "next";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { SupportClient } from "@/components/support-client";
import type { FaqItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Complaints, Queries & Ticket Tracking",
  description: "Search FAQs, raise a support ticket, or track your HC ticket status.",
};

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [faqsRes, auth] = await Promise.all([
    supabase
      .from("faqs")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    getCurrentUserAndProfile(),
  ]);

  return (
    <SupportClient
      faqs={(faqsRes.data as FaqItem[] | null) ?? []}
      defaultName={auth.profile?.full_name || ""}
      defaultEmail={auth.user?.email || ""}
      defaultPhone={auth.profile?.phone || ""}
      initialRef={sp.ref || ""}
    />
  );
}
