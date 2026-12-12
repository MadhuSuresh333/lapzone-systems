import type { Metadata } from "next";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { ServicesListClient } from "@/components/services-client";
import type { ServiceItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Home Care & Installation Services",
  description:
    "Book doorstep RO servicing, BLDC fan installation, electrical safety checks, and appliance repairs across Chennai.",
};

export default async function ServicesPage() {
  const supabase = await createClient();
  const [servicesRes, auth] = await Promise.all([
    supabase
      .from("services")
      .select("*")
      .eq("is_active", true)
      .order("featured", { ascending: false }),
    getCurrentUserAndProfile(),
  ]);

  return (
    <ServicesListClient
      services={(servicesRes.data as ServiceItem[] | null) ?? []}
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
