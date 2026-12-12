"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Star, CheckCircle2, Upload } from "lucide-react";
import { feedbackSchema } from "@/lib/validators";
import type { FeedbackItem, Product, ServiceItem } from "@/lib/types";
import { formatDateIndia } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useApp } from "./providers";

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

export function FeedbackClient({
  approvedFeedback,
  products,
  services,
  defaultName = "",
  defaultEmail = "",
}: {
  approvedFeedback: FeedbackItem[];
  products: Pick<Product, "id" | "name">[];
  services: Pick<ServiceItem, "id" | "name">[];
  defaultName?: string;
  defaultEmail?: string;
}) {
  const { t, toast } = useApp();
  const [submitted, setSubmitted] = useState(false);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      authorName: defaultName,
      authorCity: "Chennai",
      rating: 5,
      topic: "general",
      productId: null,
      serviceId: null,
      comments: "",
      email: defaultEmail,
      photoUrl: "",
      website: "",
    },
  });

  const topic = watch("topic");
  const currentRating = watch("rating");
  const photoUrl = watch("photoUrl");

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "feedback-photos");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Upload failed", description: json.error, variant: "error" });
      } else {
        setValue("photoUrl", json.url);
        toast({ title: "Photo attached", variant: "success" });
      }
    } catch {
      toast({ title: "Upload error", variant: "error" });
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: FeedbackFormValues) => {
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Could not submit feedback", description: json.error, variant: "error" });
        return;
      }
      setSubmitted(true);
      toast({
        title: "Feedback received",
        description: "Thank you! Your review is queued for moderation.",
        variant: "success",
      });
    } catch {
      toast({ title: "Network error", variant: "error" });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{t.feedback.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t.feedback.subtitle}</p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            {submitted ? (
              <div role="status" aria-live="polite" className="space-y-4">
                <div className="flex items-center gap-2 text-success">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-xl font-bold">Thank you for your feedback!</h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Our team reviews submissions within 24 hours so only genuine customer experiences appear publicly.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSubmitted(false);
                    reset();
                  }}
                >
                  Send another review
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="fb-website">Website</label>
                  <input id="fb-website" tabIndex={-1} autoComplete="off" {...register("website")} />
                </div>

                <div className="space-y-1.5">
                  <Label>Star rating *</Label>
                  <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setValue("rating", star)}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        aria-pressed={currentRating === star}
                        className="rounded-lg p-1.5 hover:bg-muted"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= currentRating
                              ? "fill-warning text-warning"
                              : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-name">Your name *</Label>
                    <Input id="fb-name" placeholder="e.g. Arvind K." {...register("authorName")} />
                    {errors.authorName && (
                      <p role="alert" className="text-xs text-destructive">
                        {errors.authorName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="fb-city">Neighbourhood</Label>
                    <Input id="fb-city" placeholder="e.g. Mylapore, Chennai" {...register("authorCity")} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fb-topic">Topic *</Label>
                  <select
                    id="fb-topic"
                    {...register("topic")}
                    className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="general">General experience</option>
                    <option value="product">A product</option>
                    <option value="service">A service</option>
                  </select>
                </div>

                {topic === "product" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-product">Which product?</Label>
                    <select
                      id="fb-product"
                      {...register("productId")}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Select product (optional)</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {topic === "service" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fb-service">Which service?</Label>
                    <select
                      id="fb-service"
                      {...register("serviceId")}
                      className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Select service (optional)</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="fb-comments">Your comments *</Label>
                  <Textarea
                    id="fb-comments"
                    placeholder="Share what worked well or how we can improve."
                    {...register("comments")}
                  />
                  {errors.comments && (
                    <p role="alert" className="text-xs text-destructive">
                      {errors.comments.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fb-email">Email (optional, never displayed publicly)</Label>
                  <Input
                    id="fb-email"
                    type="email"
                    placeholder="you@example.com"
                    {...register("email")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fb-photo">Optional photo</Label>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border bg-background px-3.5 py-2 text-xs font-semibold hover:bg-muted">
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      <span>{uploading ? "Uploading..." : "Upload image"}</span>
                      <input
                        id="fb-photo"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    {photoUrl && <span className="text-xs text-success">Photo attached</span>}
                  </div>
                </div>

                <Button type="submit" size="lg" disabled={isSubmitting || uploading} className="w-full">
                  {isSubmitting ? "Sending..." : t.feedback.cta}
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* Approved Testimonials */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold">{t.feedback.communityTitle}</h2>
          {approvedFeedback.length === 0 ? (
            <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
              No approved reviews published yet. Yours could be first!
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {approvedFeedback.map((item) => (
                <article key={item.id} className="flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-soft">
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${i < item.rating ? "fill-warning text-warning" : "text-muted"}`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium capitalize">
                        {item.topic}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">“{item.comments}”</p>
                    {item.photo_url && (
                      <div className="relative mt-3 aspect-[16/10] overflow-hidden rounded-xl border bg-muted">
                        <Image
                          src={item.photo_url}
                          alt={`Customer photo by ${item.author_name}`}
                          fill
                          sizes="300px"
                          className="object-cover"
                        />
                      </div>
                    )}
                  </div>
                  <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                    <strong className="text-foreground">{item.author_name}</strong>
                    {item.author_city ? ` • ${item.author_city}` : ""} • {formatDateIndia(item.created_at)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
