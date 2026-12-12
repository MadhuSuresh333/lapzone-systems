"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Wrench,
  ShieldCheck,
  Clock,
  BadgeIndianRupee,
  Star,
  Phone,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import type { FeedbackItem, Product, ServiceItem } from "@/lib/types";
import { formatINR, SITE_CONFIG, buildWhatsAppUrl } from "@/lib/site-config";
import { useApp } from "./providers";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./product-card";
import { MotionFade } from "./motion-fade";

export function HomeClientView({
  featuredProducts,
  featuredServices,
  testimonials,
  wishlistIds,
}: {
  featuredProducts: Product[];
  featuredServices: ServiceItem[];
  testimonials: FeedbackItem[];
  wishlistIds: string[];
}) {
  const { lang, t } = useApp();

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-secondary/50 via-background to-background py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t.home.eyebrow}
            </span>

            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {t.home.heroTitle}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg" className="h-12 px-7 text-base">
                <Link href="/products">
                  {t.common.shopProducts}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base">
                <Link href="/services">
                  <Wrench className="h-4 w-4 text-primary" aria-hidden="true" />
                  {t.common.bookService}
                </Link>
              </Button>
            </div>

            {/* Trust strip */}
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-3">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                <span>Certified PC &amp; Laptop Engineers</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Fast Turnaround &amp; Pickup</span>
              </div>
              <div className="col-span-2 flex items-center gap-2 text-xs font-medium text-muted-foreground sm:col-span-1">
                <BadgeIndianRupee className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Higher Satisfaction, Lower Cost</span>
              </div>
            </div>
          </div>

          {/* Editorial Highlight Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border bg-card p-6 shadow-elevated sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {SITE_CONFIG.slogan}
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold">
                One-place destination for Desktops, Laptops &amp; end-to-end IT care.
              </h2>
              <ul className="mt-5 space-y-3.5 text-sm">
                {[
                  "Desktops, laptops & latest accessories tailored to your exact workload and budget",
                  "Friendly, knowledgeable staff who inspire, educate & problem-solve for you",
                  "Genuine upgrades, chip-level repairs & trackable HC support tickets",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span className="text-muted-foreground">{point}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary/70 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">Direct Sales &amp; Service Desk</p>
                  <p className="font-mono text-sm font-bold">{SITE_CONFIG.phoneDisplay}</p>
                </div>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-success px-3.5 py-2 text-xs font-semibold text-success-foreground hover:opacity-95"
                >
                  {t.common.whatsappUs}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VISION & MISSION */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid gap-6 rounded-3xl border bg-card p-6 shadow-soft sm:p-8 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {SITE_CONFIG.brandName}
            </p>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              “{SITE_CONFIG.slogan}”
            </h2>
            <p className="text-sm text-muted-foreground">
              Good products and better services at best quality — built for higher customer satisfaction at lower cost.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
            <div className="rounded-2xl border bg-background p-5">
              <h3 className="font-display text-lg font-bold text-primary">Our Vision</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {SITE_CONFIG.vision}
              </p>
            </div>
            <div className="rounded-2xl border bg-background p-5">
              <h3 className="font-display text-lg font-bold text-primary">Our Mission</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {SITE_CONFIG.missionPrimary}
              </p>
              <p className="mt-2 text-xs font-medium text-foreground">
                {SITE_CONFIG.missionSecondary}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              {t.home.featuredProductsTitle}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.home.featuredProductsSubtitle}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            View all products <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredProducts.map((product, idx) => (
            <MotionFade key={product.id} delay={idx * 0.04}>
              <ProductCard
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
              />
            </MotionFade>
          ))}
        </div>
      </section>

      {/* SERVICES OVERVIEW */}
      <section className="border-y bg-secondary/35 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                {t.home.servicesOverviewTitle}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t.home.servicesOverviewSubtitle}
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Explore all services <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((svc, idx) => (
              <MotionFade key={svc.id} delay={idx * 0.04}>
                <article className="flex h-full flex-col rounded-2xl border bg-card p-6 shadow-soft">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {svc.duration_label}
                    </span>
                    <span className="font-mono text-sm font-bold">
                      From {formatINR(svc.starting_price_inr)}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-xl font-bold">
                    {lang === "ta" && svc.name_ta ? svc.name_ta : svc.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground">{svc.summary}</p>
                  <p className="mt-3 text-xs text-muted-foreground">Area: {svc.service_area}</p>

                  <div className="mt-5">
                    <Button asChild variant="outline" className="w-full">
                      <Link href={`/services/${svc.slug}`}>
                        {t.services.bookThisService}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              </MotionFade>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (3 STEPS) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            {t.home.howItWorksTitle}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t.home.howItWorksSubtitle}</p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            { title: t.home.step1Title, desc: t.home.step1Desc },
            { title: t.home.step2Title, desc: t.home.step2Desc },
            { title: t.home.step3Title, desc: t.home.step3Desc },
          ].map((step) => (
            <div key={step.title} className="rounded-2xl border bg-card p-6 shadow-soft">
              <h3 className="font-display text-lg font-bold text-primary">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* REAL APPROVED TESTIMONIALS */}
      <section className="border-y bg-card/60 py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                {t.home.testimonialsTitle}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t.home.testimonialsSubtitle}
              </p>
            </div>
            <Link
              href="/feedback"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Share your feedback <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {testimonials.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Customer testimonials will appear here once approved.
            </p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {testimonials.slice(0, 6).map((item) => (
                <blockquote
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border bg-background p-6 shadow-soft"
                >
                  <div>
                    <div className="flex items-center gap-1 text-warning" aria-label={`${item.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i < item.rating ? "fill-warning" : "text-muted"}`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-foreground">
                      “{item.comments}”
                    </p>
                  </div>
                  <footer className="mt-4 border-t pt-3 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{item.author_name}</span>
                    {item.author_city ? ` • ${item.author_city}` : ""}
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FINAL CTA BAND */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary px-6 py-10 text-primary-foreground shadow-elevated sm:px-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              {t.home.finalCtaTitle}
            </h2>
            <p className="text-sm text-primary-foreground/90 sm:text-base">
              {t.home.finalCtaSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="secondary">
              <Link href="/support">Raise a Ticket / Ask Us</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
            >
              <a href={SITE_CONFIG.phoneHref}>
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t.common.callNow}
              </a>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
