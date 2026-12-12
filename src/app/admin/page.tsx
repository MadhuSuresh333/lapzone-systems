import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminServer } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AdminClient } from "@/components/admin-client";
import type {
  Booking,
  Category,
  FeedbackItem,
  NotifyRequest,
  Product,
  ServiceItem,
  Ticket,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const adminAuth = await requireAdminServer();
  if (!adminAuth) {
    redirect("/login?next=/admin");
  }

  const admin = createAdminClient();
  const [
    productsRes,
    categoriesRes,
    servicesRes,
    bookingsRes,
    ticketsRes,
    feedbackRes,
    notifyRes,
  ] = await Promise.all([
    admin
      .from("products")
      .select("*, categories(*), product_images(*)")
      .order("created_at", { ascending: false }),
    admin.from("categories").select("*").order("sort_order", { ascending: true }),
    admin.from("services").select("*").order("created_at", { ascending: false }),
    admin
      .from("bookings")
      .select("*, services(name, slug), products(name, slug)")
      .order("created_at", { ascending: false }),
    admin.from("tickets").select("*").order("created_at", { ascending: false }),
    admin.from("feedback").select("*").order("created_at", { ascending: false }),
    admin
      .from("notify_requests")
      .select("*, products(name, slug, stock)")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <AdminClient
      initialProducts={(productsRes.data as Product[] | null) ?? []}
      categories={(categoriesRes.data as Category[] | null) ?? []}
      initialServices={(servicesRes.data as ServiceItem[] | null) ?? []}
      initialBookings={(bookingsRes.data as Booking[] | null) ?? []}
      initialTickets={(ticketsRes.data as Ticket[] | null) ?? []}
      initialFeedback={(feedbackRes.data as FeedbackItem[] | null) ?? []}
      initialNotifyRequests={(notifyRes.data as NotifyRequest[] | null) ?? []}
    />
  );
}
