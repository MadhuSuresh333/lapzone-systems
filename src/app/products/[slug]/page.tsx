import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient, getCurrentUserAndProfile } from "@/lib/supabase/server";
import { SITE_CONFIG, getSiteUrl } from "@/lib/site-config";
import { ProductDetailClient } from "@/components/product-detail-client";
import type { Product, Review } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("products")
    .select("name, short_description, product_images(url, is_primary)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!product) return { title: "Product Not Found" };

  const primaryImg =
    (product.product_images as { url: string; is_primary: boolean }[] | undefined)?.find(
      (i) => i.is_primary
    )?.url || (product.product_images as { url: string }[] | undefined)?.[0]?.url;

  return {
    title: product.name,
    description: product.short_description,
    openGraph: {
      title: product.name,
      description: product.short_description,
      images: primaryImg ? [{ url: primaryImg }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select("*, categories(*), product_images(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!product) {
    notFound();
  }

  // Increment product view counter safely
  await supabase.rpc("increment_product_view", { p_slug: slug });

  const [reviewsRes, relatedRes, auth] = await Promise.all([
    supabase
      .from("reviews")
      .select("*")
      .eq("product_id", product.id)
      .eq("is_approved", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("*, categories(*), product_images(*)")
      .eq("is_active", true)
      .neq("id", product.id)
      .limit(3),
    getCurrentUserAndProfile(),
  ]);

  let isWishlisted = false;
  if (auth.user) {
    const { data: wl } = await supabase
      .from("wishlist")
      .select("id")
      .eq("user_id", auth.user.id)
      .eq("product_id", product.id)
      .maybeSingle();
    isWishlisted = Boolean(wl);
  }

  const typedProduct = product as Product;
  const typedReviews = (reviewsRes.data as Review[] | null) ?? [];
  const siteUrl = getSiteUrl();
  const primaryImage = typedProduct.product_images?.[0]?.url;

  const avgRating =
    typedReviews.length > 0
      ? Number(
          (
            typedReviews.reduce((acc, r) => acc + r.rating, 0) / typedReviews.length
          ).toFixed(1)
        )
      : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: typedProduct.name,
    sku: typedProduct.sku,
    description: typedProduct.short_description,
    image: primaryImage ? [primaryImage] : undefined,
    brand: {
      "@type": "Brand",
      name: SITE_CONFIG.brandName,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: typedProduct.price_inr,
      availability:
        typedProduct.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: siteUrl ? `${siteUrl}/products/${typedProduct.slug}` : undefined,
    },
    ...(avgRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: typedReviews.length,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={typedProduct}
        reviews={typedReviews}
        relatedProducts={(relatedRes.data as Product[] | null) ?? []}
        isWishlisted={isWishlisted}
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
    </>
  );
}
