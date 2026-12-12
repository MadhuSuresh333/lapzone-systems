"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, GitCompareArrows, Bell, ArrowRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatINR, getAvailabilityMeta } from "@/lib/site-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApp } from "./providers";
import { NotifyMeModal } from "./notify-dialog";

export function ProductCard({
  product,
  isWishlisted = false,
  onToggleWishlist,
}: {
  product: Product;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => Promise<void> | void;
}) {
  const { lang, t, compareItems, toggleCompare, toast } = useApp();
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [optimisticSaved, setOptimisticSaved] = useState(isWishlisted);

  React.useEffect(() => {
    setOptimisticSaved(isWishlisted);
  }, [isWishlisted]);

  const primaryImage =
    product.product_images?.find((img) => img.is_primary) ||
    product.product_images?.[0];
  const availability = getAvailabilityMeta(product.stock, product.low_stock_threshold);
  const isCompared = compareItems.some((c) => c.id === product.id);
  const displayName = lang === "ta" && product.name_ta ? product.name_ta : product.name;

  const handleHeart = async () => {
    const next = !optimisticSaved;
    setOptimisticSaved(next);
    if (onToggleWishlist) {
      await onToggleWishlist(product.id);
    } else {
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        });
        if (res.status === 401) {
          setOptimisticSaved(!next);
          toast({
            title: "Sign in to save items",
            description: "Create a free account or sign in to manage your wishlist.",
            variant: "info",
          });
          return;
        }
        const json = await res.json();
        setOptimisticSaved(Boolean(json.saved));
        toast({
          title: json.saved ? "Saved to wishlist" : "Removed from wishlist",
          variant: "success",
        });
      } catch {
        setOptimisticSaved(!next);
        toast({ title: "Could not update wishlist", variant: "error" });
      }
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow hover:shadow-elevated">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={primaryImage.alt_text || product.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </Link>

        {/* Top Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={availability.tone}>
            {lang === "ta" ? availability.labelTa : availability.labelEn}
          </Badge>
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleHeart}
          aria-label={optimisticSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={optimisticSaved}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border bg-card/90 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-card"
        >
          <Heart
            className={`h-4 w-4 ${optimisticSaved ? "fill-primary text-primary" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {product.categories && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {lang === "ta" && product.categories.name_ta
              ? product.categories.name_ta
              : product.categories.name}
          </p>
        )}

        <h3 className="mt-1 font-display text-lg font-bold leading-snug">
          <Link href={`/products/${product.slug}`} className="hover:text-primary">
            {displayName}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
          {product.short_description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-lg font-bold text-foreground">
              {formatINR(product.price_inr)}
            </span>
            {product.compare_at_inr && product.compare_at_inr > product.price_inr && (
              <span className="font-mono text-xs text-muted-foreground line-through">
                {formatINR(product.compare_at_inr)}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {product.stock > 0 ? (
              <Button asChild className="flex-1">
                <Link href={`/products/${product.slug}`}>
                  {t.common.viewDetails}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => setNotifyOpen(true)}
              >
                <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                {t.common.notifyMe}
              </Button>
            )}

            <Button
              type="button"
              variant={isCompared ? "default" : "outline"}
              size="icon"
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
                  imageUrl: primaryImage?.url,
                  categoryName: product.categories?.name,
                })
              }
              aria-label={isCompared ? `Remove ${product.name} from compare` : `Add ${product.name} to compare`}
              aria-pressed={isCompared}
              title={t.common.compare}
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <NotifyMeModal
        productId={product.id}
        productName={product.name}
        open={notifyOpen}
        onClose={() => setNotifyOpen(false)}
      />
    </article>
  );
}
