"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, Heart, Ticket as TicketIcon, Calendar, MessageSquare, Trash2 } from "lucide-react";
import { profileSchema } from "@/lib/validators";
import type { Booking, FeedbackItem, Product, Profile, Ticket } from "@/lib/types";
import { formatINR } from "@/lib/site-config";
import { formatDateIndia } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { useApp } from "./providers";

type ProfileFormValues = z.infer<typeof profileSchema>;

export function AccountClient({
  email,
  profile,
  wishlistProducts: initialWishlist,
  tickets,
  bookings,
  feedbackList,
}: {
  email: string;
  profile: Profile | null;
  wishlistProducts: Product[];
  tickets: Ticket[];
  bookings: Booking[];
  feedbackList: FeedbackItem[];
}) {
  const { toast, setLang } = useApp();
  const [tab, setTab] = useState<"profile" | "wishlist" | "bookings" | "tickets" | "feedback">("profile");
  const [wishlist, setWishlist] = useState(initialWishlist);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.full_name || "",
      phone: profile?.phone || "",
      cityArea: profile?.city_area || "",
      notifyEmail: profile?.notify_email ?? true,
      notifyBackInStock: profile?.notify_back_in_stock ?? true,
      notifyServiceUpdates: profile?.notify_service_updates ?? true,
      preferredLang: profile?.preferred_lang ?? "en",
    },
  });

  const onSaveProfile = async (values: ProfileFormValues) => {
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Could not save profile", description: json.error, variant: "error" });
        return;
      }
      setLang(values.preferredLang);
      toast({ title: "Profile & preferences updated", variant: "success" });
    } catch {
      toast({ title: "Network error", variant: "error" });
    }
  };

  const removeWishlistItem = async (productId: string) => {
    const prev = wishlist;
    setWishlist((w) => w.filter((p) => p.id !== productId));
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Removed from wishlist", variant: "info" });
    } catch {
      setWishlist(prev);
      toast({ title: "Failed to remove item", variant: "error" });
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "wishlist", label: `Wishlist (${wishlist.length})`, icon: Heart },
    { id: "bookings", label: `Bookings (${bookings.length})`, icon: Calendar },
    { id: "tickets", label: `Tickets (${tickets.length})`, icon: TicketIcon },
    { id: "feedback", label: `Feedback (${feedbackList.length})`, icon: MessageSquare },
  ] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">My Account</h1>
          <p className="mt-1 text-sm text-muted-foreground">{email}</p>
        </div>
        {profile?.role === "admin" && (
          <Button asChild>
            <Link href="/admin">Open Admin Dashboard</Link>
          </Button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Account sections">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-primary text-primary-foreground" : "border bg-card hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* PROFILE & PREFERENCES */}
      {tab === "profile" && (
        <form
          onSubmit={handleSubmit(onSaveProfile)}
          className="mt-6 max-w-2xl space-y-5 rounded-3xl border bg-card p-6 shadow-soft"
        >
          <h2 className="font-display text-xl font-bold">Profile &amp; Notification Preferences</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-name">Full name</Label>
              <Input id="prof-name" {...register("fullName")} />
              {errors.fullName && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.fullName.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-phone">Mobile number</Label>
              <Input id="prof-phone" type="tel" {...register("phone")} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prof-city">Chennai locality</Label>
              <Input id="prof-city" placeholder="e.g. Adyar, Chennai" {...register("cityArea")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prof-lang">Preferred language</Label>
              <select
                id="prof-lang"
                {...register("preferredLang")}
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 border-t pt-4">
            <p className="text-sm font-semibold">Notification Preferences</p>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded" {...register("notifyEmail")} />
              <span>Email confirmations for tickets and bookings</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded" {...register("notifyBackInStock")} />
              <span>Back-in-stock alerts for saved products</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-4 w-4 rounded" {...register("notifyServiceUpdates")} />
              <span>Technician visit &amp; seasonal maintenance reminders</span>
            </label>
          </div>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </form>
      )}

      {/* WISHLIST */}
      {tab === "wishlist" && (
        <div className="mt-6">
          {wishlist.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">Your wishlist is empty.</p>
              <Button asChild className="mt-4">
                <Link href="/products">Browse products</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wishlist.map((product) => (
                <div key={product.id} className="flex flex-col justify-between rounded-2xl border bg-card p-5">
                  <div>
                    <h3 className="font-display text-lg font-bold">{product.name}</h3>
                    <p className="mt-1 font-mono text-sm font-semibold">{formatINR(product.price_inr)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {product.stock > 0 ? `${product.stock} in stock` : "Currently out of stock"}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <Button asChild size="sm" className="flex-1">
                      <Link href={`/products/${product.slug}`}>View product</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Remove ${product.name} from wishlist`}
                      onClick={() => removeWishlistItem(product.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BOOKINGS */}
      {tab === "bookings" && (
        <div className="mt-6 space-y-3">
          {bookings.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">No service bookings or enquiries yet.</p>
              <Button asChild className="mt-4">
                <Link href="/services">Book a service</Link>
              </Button>
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{b.booking_ref}</span>
                    <Badge variant={b.status === "completed" ? "success" : b.status === "cancelled" ? "destructive" : "warning"}>
                      {b.status}
                    </Badge>
                  </div>
                  <p className="mt-1 font-semibold">
                    {b.services?.name || b.products?.name || "Home Care Request"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {b.address_area} • {b.preferred_date ? `${b.preferred_date} (${b.time_slot || ""})` : formatDateIndia(b.created_at)}
                  </p>
                </div>
                <span className="text-xs capitalize text-muted-foreground">
                  {b.request_type.replace("_", " ")}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* TICKETS */}
      {tab === "tickets" && (
        <div className="mt-6 space-y-3">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">You have not raised any support tickets.</p>
              <Button asChild className="mt-4">
                <Link href="/support">Go to support</Link>
              </Button>
            </div>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{t.ticket_ref}</span>
                    <Badge
                      variant={
                        t.status === "resolved"
                          ? "success"
                          : t.status === "in_progress"
                          ? "default"
                          : "warning"
                      }
                    >
                      {t.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 font-semibold">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    Opened {formatDateIndia(t.created_at)}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/support?ref=${encodeURIComponent(t.ticket_ref)}`}>View thread</Link>
                </Button>
              </div>
            ))
          )}
        </div>
      )}

      {/* FEEDBACK */}
      {tab === "feedback" && (
        <div className="mt-6 space-y-3">
          {feedbackList.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center">
              <p className="text-sm text-muted-foreground">You have not submitted feedback yet.</p>
              <Button asChild className="mt-4">
                <Link href="/feedback">Share feedback</Link>
              </Button>
            </div>
          ) : (
            feedbackList.map((fb) => (
              <div key={fb.id} className="rounded-2xl border bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{fb.rating} / 5 Stars • {fb.topic}</span>
                  <Badge variant={fb.status === "approved" ? "success" : fb.status === "rejected" ? "destructive" : "warning"}>
                    {fb.status}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{fb.comments}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
