"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useApp } from "@/components/providers";
import { formatINR, getAvailabilityMeta } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ComparePage() {
  const { compareItems, removeCompare, clearCompare } = useApp();

  const allSpecKeys = Array.from(
    new Set(compareItems.flatMap((item) => Object.keys(item.specs || {})))
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to products
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
            Compare Products Side by Side
          </h1>
        </div>
        {compareItems.length > 0 && (
          <Button type="button" variant="outline" onClick={clearCompare}>
            Clear compare list
          </Button>
        )}
      </div>

      {compareItems.length === 0 ? (
        <div className="mt-10 rounded-3xl border bg-card p-10 text-center">
          <h2 className="font-display text-xl font-bold">No products selected yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Click the Compare icon on up to 3 products in the catalogue to compare prices, stock, warranty, and specs.
          </p>
          <Button asChild className="mt-5">
            <Link href="/products">Browse products</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border bg-card shadow-soft">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="w-44 bg-muted/40 p-4 font-semibold text-muted-foreground">
                  Product
                </th>
                {compareItems.map((item) => (
                  <th key={item.id} className="p-4 align-top">
                    <div className="space-y-2">
                      {item.imageUrl && (
                        <div className="relative aspect-[4/3] w-40 overflow-hidden rounded-xl bg-muted">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="160px"
                            className="object-cover"
                          />
                        </div>
                      )}
                      <Link
                        href={`/products/${item.slug}`}
                        className="block font-display text-base font-bold hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeCompare(item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr>
                <th className="bg-muted/40 p-4 font-medium text-muted-foreground">Price (INR)</th>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 font-mono text-base font-bold">
                    {formatINR(item.price_inr)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-muted/40 p-4 font-medium text-muted-foreground">Availability</th>
                {compareItems.map((item) => {
                  const meta = getAvailabilityMeta(item.stock);
                  return (
                    <td key={item.id} className="p-4">
                      <Badge variant={meta.tone}>{meta.labelEn}</Badge>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <th className="bg-muted/40 p-4 font-medium text-muted-foreground">Delivery</th>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-muted-foreground">
                    {item.ship_estimate}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="bg-muted/40 p-4 font-medium text-muted-foreground">Warranty</th>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-4 text-muted-foreground">
                    {item.warranty || "Standard warranty"}
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((specKey) => (
                <tr key={specKey}>
                  <th className="bg-muted/40 p-4 font-medium text-muted-foreground">{specKey}</th>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-4">
                      {item.specs?.[specKey] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
