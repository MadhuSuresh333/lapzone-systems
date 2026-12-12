"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Phone, MessageCircle } from "lucide-react";
import type { ServiceItem } from "@/lib/types";
import { SITE_CONFIG, buildWhatsAppUrl, formatINR } from "@/lib/site-config";
import { useApp } from "./providers";
import { Button } from "@/components/ui/button";
import { BookingForm } from "./booking-form";

export function ServicesListClient({
  services,
  userProfile,
}: {
  services: ServiceItem[];
  userProfile?: { name?: string | null; email?: string | null; phone?: string | null } | null;
}) {
  const { lang, t } = useApp();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b pb-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{t.services.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">{t.services.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href="#book">{t.common.bookService}</a>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href={SITE_CONFIG.phoneHref}>
              <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
              {t.common.callNow}
            </a>
          </Button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((svc) => (
          <article
            key={svc.id}
            className="flex flex-col rounded-2xl border bg-card p-6 shadow-soft transition-shadow hover:shadow-elevated"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {svc.duration_label}
              </span>
              <span className="font-mono text-base font-bold">
                From {formatINR(svc.starting_price_inr)}
              </span>
            </div>

            <h2 className="mt-4 font-display text-xl font-bold">
              <Link href={`/services/${svc.slug}`} className="hover:text-primary">
                {lang === "ta" && svc.name_ta ? svc.name_ta : svc.name}
              </Link>
            </h2>

            <p className="mt-2 flex-1 text-sm text-muted-foreground">{svc.summary}</p>

            <p className="mt-4 flex items-start gap-1.5 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>{svc.service_area}</span>
            </p>

            <div className="mt-5 flex items-center gap-2">
              <Button asChild className="flex-1">
                <Link href={`/services/${svc.slug}`}>
                  {t.services.bookThisService}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="icon" title={t.common.whatsappUs}>
                <a
                  href={buildWhatsAppUrl(
                    `Hello Lapzone Systems Sales & Service, I'd like to enquire about "${svc.name}".`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`WhatsApp about ${svc.name}`}
                >
                  <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </article>
        ))}
      </div>

      {/* General Quick Booking Section */}
      <section id="book" className="mt-14 rounded-3xl border bg-card p-6 shadow-soft sm:p-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold">{t.services.bookingFormTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a slot for doorstep installation, annual maintenance, or a custom quote across Chennai.
          </p>
        </div>
        <div className="mt-6">
          <BookingForm
            requestType="service_booking"
            itemName="General Desktop / Laptop Service Visit"
            defaultName={userProfile?.name || ""}
            defaultEmail={userProfile?.email || ""}
            defaultPhone={userProfile?.phone || ""}
          />
        </div>
      </section>
    </div>
  );
}
