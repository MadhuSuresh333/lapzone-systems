"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, SlidersHorizontal, GitCompareArrows, X } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { formatINR } from "@/lib/site-config";
import { useApp } from "./providers";
import { ProductCard } from "./product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 6;

export function ProductsBrowser({
  products,
  categories,
  initialQuery = "",
  initialWishlistIds = [],
}: {
  products: Product[];
  categories: Category[];
  initialQuery?: string;
  initialWishlistIds?: string[];
}) {
  const { lang, t, compareItems, removeCompare, clearCompare, recentlyViewed } = useApp();
  const [search, setSearch] = useState(initialQuery);
  const [categorySlug, setCategorySlug] = useState("all");
  const [priceBand, setPriceBand] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [page, setPage] = useState(1);
  const [isPending, startTransition] = useTransition();

  const updateFilter = (fn: () => void) => {
    startTransition(() => {
      fn();
      setPage(1);
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.name_ta || ""} ${p.short_description} ${p.sku} ${p.categories?.name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categorySlug !== "all" && p.categories?.slug !== categorySlug) {
        return false;
      }
      if (priceBand === "under_3000" && p.price_inr >= 3000) return false;
      if (priceBand === "3000_10000" && (p.price_inr < 3000 || p.price_inr > 10000)) return false;
      if (priceBand === "above_10000" && p.price_inr <= 10000) return false;

      if (availability === "in_stock" && p.stock <= 0) return false;
      if (
        availability === "low_stock" &&
        (p.stock <= 0 || p.stock > p.low_stock_threshold)
      ) {
        return false;
      }
      if (availability === "out_of_stock" && p.stock > 0) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.price_inr - b.price_inr;
      if (sortBy === "price_desc") return b.price_inr - a.price_inr;
      if (sortBy === "popular") return b.view_count - a.view_count;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [products, search, categorySlug, priceBand, availability, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    updateFilter(() => {
      setSearch("");
      setCategorySlug("all");
      setPriceBand("all");
      setAvailability("all");
      setSortBy("featured");
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{t.products.title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{t.products.subtitle}</p>
        </div>
        <Button asChild size="lg">
          <Link href="/services#book">Need installation help? Book a visit</Link>
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="mt-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <label htmlFor="product-search" className="sr-only">
            {t.products.searchLabel}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="product-search"
            type="search"
            value={search}
            onChange={(e) => updateFilter(() => setSearch(e.target.value))}
            placeholder={t.products.searchLabel + "..."}
            className="pl-9"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="sr-only">
            Category
          </label>
          <select
            id="filter-category"
            value={categorySlug}
            onChange={(e) => updateFilter(() => setCategorySlug(e.target.value))}
            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{t.products.categoryAll}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {lang === "ta" && cat.name_ta ? cat.name_ta : cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-price" className="sr-only">
            Price range
          </label>
          <select
            id="filter-price"
            value={priceBand}
            onChange={(e) => updateFilter(() => setPriceBand(e.target.value))}
            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">All prices (INR)</option>
            <option value="under_3000">Under ₹3,000</option>
            <option value="3000_10000">₹3,000 – ₹10,000</option>
            <option value="above_10000">Above ₹10,000</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1 lg:grid-cols-1">
          <label htmlFor="filter-availability" className="sr-only">
            Availability
          </label>
          <select
            id="filter-availability"
            value={availability}
            onChange={(e) => updateFilter(() => setAvailability(e.target.value))}
            className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">{t.products.availabilityAll}</option>
            <option value="in_stock">{t.products.inStockOnly}</option>
            <option value="low_stock">{t.products.lowStockOnly}</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
        </div>
      </div>

      {/* Results count & Sort */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Showing <strong>{filtered.length}</strong> product{filtered.length === 1 ? "" : "s"}
        </p>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="sort-products" className="text-xs font-medium text-muted-foreground">
            Sort:
          </label>
          <select
            id="sort-products"
            value={sortBy}
            onChange={(e) => updateFilter(() => setSortBy(e.target.value))}
            className="h-9 rounded-xl border border-input bg-card px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="featured">{t.products.sortFeatured}</option>
            <option value="price_asc">{t.products.sortPriceLow}</option>
            <option value="price_desc">{t.products.sortPriceHigh}</option>
            <option value="popular">{t.products.sortPopular}</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {isPending ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border bg-card p-4 space-y-3">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="mt-10 rounded-2xl border bg-card p-10 text-center">
          <h2 className="font-display text-xl font-bold">{t.products.emptyTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t.products.emptyAction}</p>
          <Button type="button" onClick={resetFilters} className="mt-4">
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={initialWishlistIds.includes(product.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav aria-label="Product pagination" className="mt-10 flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          {Array.from({ length: totalPages }).map((_, idx) => {
            const p = idx + 1;
            return (
              <Button
                key={p}
                type="button"
                variant={p === safePage ? "default" : "outline"}
                size="sm"
                onClick={() => setPage(p)}
                aria-current={p === safePage ? "page" : undefined}
              >
                {p}
              </Button>
            );
          })}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </nav>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-14 border-t pt-10">
          <h2 className="font-display text-xl font-bold">{t.products.recentlyViewed}</h2>
          <div className="mt-4 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            {recentlyViewed.map((item) => (
              <Link
                key={item.id}
                href={`/products/${item.slug}`}
                className="group rounded-xl border bg-card p-3 transition-shadow hover:shadow-soft"
              >
                <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                  {item.imageUrl && (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  )}
                </div>
                <p className="mt-2 truncate text-xs font-semibold group-hover:text-primary">
                  {item.name}
                </p>
                <p className="font-mono text-xs text-muted-foreground">
                  {formatINR(item.price_inr)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Compare Bar */}
      {compareItems.length > 0 && (
        <div className="mt-10 rounded-2xl border bg-card p-4 shadow-elevated">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-5 w-5 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {t.products.compareBarTitle} ({compareItems.length}/3)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {compareItems.map((item) => (
                <span
                  key={item.id}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs"
                >
                  <span className="max-w-[140px] truncate">{item.name}</span>
                  <button
                    type="button"
                    onClick={() => removeCompare(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={clearCompare}>
                Clear
              </Button>
              <Button asChild size="sm">
                <Link href="/compare">Compare now</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
