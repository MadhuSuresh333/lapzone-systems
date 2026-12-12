"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Bell,
  GitCompareArrows,
  Heart,
  MessageCircle,
  Phone,
  Share2,
  Star,
  Truck,
  ZoomIn,
  X,
  ShieldCheck,
} from "lucide-react";
import type { Product, Review } from "@/lib/types";
import {
  SITE_CONFIG,
  buildWhatsAppUrl,
  formatINR,
  getAvailabilityMeta,
} from "@/lib/site-config";
import { formatDateIndia } from "@/lib/utils";
import { useApp } from "./providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { ProductCard } from "./product-card";
import { BookingForm } from "./booking-form";
import { NotifyMeModal } from "./notify-dialog";

export function ProductDetailClient({
  product,
  reviews: initialReviews,
  relatedProducts,
  isWishlisted: initialWishlisted,
  userProfile,
}: {
  product: Product;
  reviews: Review[];
  relatedProducts: Product[];
  isWishlisted: boolean;
  userProfile?: { name?: string | null; email?: string | null; phone?: string | null } | null;
}) {
  const { lang, t, addRecentlyViewed, compareItems, toggleCompare, toast } = useApp();
  const images =
    product.product_images && product.product_images.length > 0
      ? [...product.product_images].sort((a, b) => a.sort_order - b.sort_order)
      : [];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [reviews, setReviews] = useState(initialReviews);

  // Review form state
  const [revName, setRevName] = useState(userProfile?.name || "");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revLoading, setRevLoading] = useState(false);

  const activeImage = images[activeImageIdx];
  const availability = getAvailabilityMeta(product.stock, product.low_stock_threshold);
  const isCompared = compareItems.some((c) => c.id === product.id);
  const displayName = lang === "ta" && product.name_ta ? product.name_ta : product.name;

  useEffect(() => {
    addRecentlyViewed({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price_inr: product.price_inr,
      stock: product.stock,
      imageUrl: images[0]?.url,
    });
  }, [product.id, product.slug, product.name, product.price_inr, product.stock, images, addRecentlyViewed]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleWishlist = async () => {
    const next = !wishlisted;
    setWishlisted(next);
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });
      if (res.status === 401) {
        setWishlisted(!next);
        toast({
          title: "Sign in to save items",
          description: "Please sign in or create an account to save products.",
          variant: "info",
        });
        return;
      }
      const json = await res.json();
      setWishlisted(Boolean(json.saved));
      toast({
        title: json.saved ? "Saved for later" : "Removed from saved items",
        variant: "success",
      });
    } catch {
      setWishlisted(!next);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: product.short_description, url });
        return;
      } catch {
        // Fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: "Product URL copied to clipboard.", variant: "success" });
    } catch {
      toast({ title: "Share link", description: url, variant: "info" });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: res.status === 401 ? "Sign in required" : "Could not post review",
          description: json.error,
          variant: "error",
        });
      } else {
        setReviews((prev) => [json.review, ...prev]);
        setRevTitle("");
        setRevComment("");
        toast({ title: "Review published", variant: "success" });
      }
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setRevLoading(false);
    }
  };

  const whatsappMessage = `Hello Lapzone Systems Sales & Service, I am interested in "${product.name}" (SKU: ${product.sku}, Qty: ${quantity}). Could you help me with pricing, availability, or setup?`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.common.backToProducts}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="space-y-3 lg:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border bg-muted">
            {activeImage ? (
              <>
                <Image
                  src={activeImage.url}
                  alt={activeImage.alt_text || product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom product image"
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl border bg-card/90 px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur hover:bg-card"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  Zoom
                </button>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No image available
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                    idx === activeImageIdx ? "border-primary" : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image src={img.url} alt={img.alt_text} fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary & Primary CTAs */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.categories && (
              <Badge variant="secondary">{product.categories.name}</Badge>
            )}
            <Badge variant={availability.tone}>
              {lang === "ta" ? availability.labelTa : availability.labelEn}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">SKU: {product.sku}</span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {displayName}
          </h1>

          {avgRating && (
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="h-4 w-4 fill-warning text-warning" aria-hidden="true" />
                {avgRating}
              </span>
              <span className="text-muted-foreground">({reviews.length} customer reviews)</span>
            </div>
          )}

          <p className="text-base leading-relaxed text-muted-foreground">
            {product.short_description}
          </p>

          <div className="rounded-2xl border bg-card p-5 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold">{formatINR(product.price_inr)}</span>
              {product.compare_at_inr && product.compare_at_inr > product.price_inr && (
                <span className="font-mono text-base text-muted-foreground line-through">
                  {formatINR(product.compare_at_inr)}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t.common.currencyNote}</p>

            <div className="flex flex-wrap gap-4 border-t pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                {product.ship_estimate}
              </span>
              {product.warranty && (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                  {product.warranty}
                </span>
              )}
            </div>
          </div>

          {/* Quantity + CTAs */}
          <div className="space-y-3">
            {product.stock > 0 && (
              <div className="flex items-center gap-3">
                <Label htmlFor="detail-qty">Quantity</Label>
                <div className="inline-flex items-center rounded-xl border bg-card">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="h-10 w-10 text-base font-semibold hover:bg-muted rounded-l-xl"
                  >
                    −
                  </button>
                  <input
                    id="detail-qty"
                    type="number"
                    min={1}
                    max={Math.max(1, product.stock)}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="h-10 w-14 bg-transparent text-center font-mono text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="h-10 w-10 text-base font-semibold hover:bg-muted rounded-r-xl"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              {product.stock > 0 ? (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setEnquiryOpen((v) => !v)}
                  className="flex-1 sm:flex-none"
                >
                  Enquire / Request to buy
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setNotifyOpen(true)}
                  className="flex-1 sm:flex-none"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Notify me when available
                </Button>
              )}

              <Button asChild variant="outline" size="lg">
                <a
                  href={buildWhatsAppUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
                  {t.common.whatsappUs}
                </a>
              </Button>

              <Button asChild variant="outline" size="lg">
                <a href={SITE_CONFIG.phoneHref}>
                  <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                  {t.common.callNow}
                </a>
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={handleWishlist}>
                <Heart
                  className={`h-4 w-4 ${wishlisted ? "fill-primary text-primary" : ""}`}
                  aria-hidden="true"
                />
                {wishlisted ? t.common.saved : t.common.saveForLater}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  toggleCompare({
                    id: product.id,
                    slug: product.slug,
                    name: product.name,
                    price_inr: product.price_inr,
                    stock: product.stock,
                    ship_estimate: product.ship_estimate,
                    warranty: product.warranty,
                    specs: product.specs ?? {},
                    imageUrl: images[0]?.url,
                    categoryName: product.categories?.name,
                  })
                }
              >
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                {isCompared ? "In compare list" : t.common.compare}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleShare}>
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share
              </Button>
            </div>
          </div>

          {/* Inline Request to Buy Form */}
          {enquiryOpen && (
            <div className="rounded-2xl border bg-card p-5 shadow-soft">
              <h2 className="mb-3 font-display text-lg font-bold">
                Request to Buy — {product.name}
              </h2>
              <BookingForm
                productId={product.id}
                requestType="product_enquiry"
                itemName={product.name}
                defaultName={userProfile?.name || ""}
                defaultEmail={userProfile?.email || ""}
                defaultPhone={userProfile?.phone || ""}
                showQuantity
                submitLabel="Submit purchase request"
              />
            </div>
          )}
        </div>
      </div>

      {/* Description & Specs Table */}
      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold">Product Overview</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
            {product.description}
          </p>
        </section>

        <section className="lg:col-span-5">
          <h2 className="font-display text-2xl font-bold">Specifications</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border bg-card">
            <table className="w-full text-sm">
              <tbody>
                {Object.entries(product.specs ?? {}).map(([k, v]) => (
                  <tr key={k} className="border-b last:border-b-0">
                    <th className="w-2/5 bg-muted/40 px-4 py-3 text-left font-medium text-muted-foreground">
                      {k}
                    </th>
                    <td className="px-4 py-3 font-medium">{String(v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Reviews */}
      <section className="mt-14 border-t pt-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold">
              Customer Reviews {avgRating ? `(${avgRating} ★)` : ""}
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No reviews yet. Be the first verified customer to share your experience.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <article key={rev.id} className="rounded-2xl border bg-card p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-warning">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${i < rev.rating ? "fill-warning" : "text-muted"}`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formatDateIndia(rev.created_at)}
                      </span>
                    </div>
                    {rev.title && <h3 className="mt-2 font-semibold">{rev.title}</h3>}
                    <p className="mt-1 text-sm text-muted-foreground">{rev.comment}</p>
                    <p className="mt-2 text-xs font-medium">— {rev.author_name}</p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="rounded-2xl border bg-card p-6 space-y-4">
              <h3 className="font-display text-lg font-bold">Write a Product Review</h3>
              <p className="text-xs text-muted-foreground">
                Signed-in customers can post a review directly.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="rev-name">Your name</Label>
                <Input
                  id="rev-name"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="e.g. Meenakshi R."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-rating">Rating</Label>
                <select
                  id="rev-rating"
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-title">Headline (optional)</Label>
                <Input
                  id="rev-title"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Quiet & efficient in Adyar summer"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rev-comment">Your review</Label>
                <Textarea
                  id="rev-comment"
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share build quality, delivery, or installation feedback."
                />
              </div>
              <Button type="submit" disabled={revLoading} className="w-full">
                {revLoading ? "Submitting..." : "Publish review"}
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 border-t pt-10">
          <h2 className="font-display text-2xl font-bold">Related Products</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Lightbox */}
      {zoomOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed product photo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute right-4 top-4 rounded-full bg-card p-2 text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative h-[80vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <Image
              src={activeImage.url}
              alt={activeImage.alt_text || product.name}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}

      <NotifyMeModal
        productId={product.id}
        productName={product.name}
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
      />
    </div>
  );
}
