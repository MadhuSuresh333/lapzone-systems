import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { ServiceDetailClient } from "@/components/service-detail-client";
import type { ServiceItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("services")
    .select("name, summary")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!data) return { title: "Service Not Found" };
  return { title: data.name, description: data.summary };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const [svcRes, auth] = await Promise.all([
    supabase
      .from("services")
      .select("*")
      .eq("slug", slug)
      .eq("is_active", true)
      .single(),
    getCurrentUserAndProfile(),
  ]);

  if (!svcRes.data) {
    notFound();
  }

  return (
    <ServiceDetailClient
      service={svcRes.data as ServiceItem}
      userProfile={
        auth.user
          ? {
              name: auth.profile?.full_name,
              email: auth.user.email,
              phone: auth.profile?.phone,
            }
          : null
      }
    />
  );
}
