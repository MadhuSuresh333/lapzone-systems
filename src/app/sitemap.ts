import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl() || "https://lapzone-systems.vercel.app";
  const staticRoutes = [
    "",
    "/products",
    "/services",
    "/feedback",
    "/support",
    "/compare",
    "/privacy",
    "/terms",
    "/returns",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  try {
    const supabase = await createClient();
    const [productsRes, servicesRes] = await Promise.all([
      supabase.from("products").select("slug, updated_at").eq("is_active", true),
      supabase.from("services").select("slug, updated_at").eq("is_active", true),
    ]);

    const productUrls = (productsRes.data ?? []).map((p) => ({
      url: `${base}/products/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "daily" as const,
      priority: 0.9,
    }));

    const serviceUrls = (servicesRes.data ?? []).map((s) => ({
      url: `${base}/services/${s.slug}`,
      lastModified: new Date(s.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }));

    return [...staticRoutes, ...productUrls, ...serviceUrls];
  } catch {
    return staticRoutes;
  }
}
