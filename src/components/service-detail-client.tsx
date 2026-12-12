"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, MapPin, Phone, MessageCircle } from "lucide-react";
import type { ServiceItem } from "@/lib/types";
import { SITE_CONFIG, buildWhatsAppUrl, formatINR } from "@/lib/site-config";
import { useApp } from "./providers";
import { Button } from "@/components/ui/button";
import { BookingForm } from "./booking-form";

export function ServiceDetailClient({
  service,
  userProfile,
}: {
  service: ServiceItem;
  userProfile?: { name?: string | null; email?: string | null; phone?: string | null } | null;
}) {
  const { lang, t } = useApp();
  const [requestType, setRequestType] = useState<"service_booking" | "quote_request">(
    "service_booking"
  );
  const displayName = lang === "ta" && service.name_ta ? service.name_ta : service.name;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.common.backToServices}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {service.duration_label}
            </span>
            <span className="font-mono text-sm font-bold text-foreground">
              Starting at {formatINR(service.starting_price_inr)}
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold sm:text-4xl">{displayName}</h1>
          <p className="text-base leading-relaxed text-muted-foreground">{service.description}</p>

          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Service Area: {service.service_area}</span>
          </p>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              size="lg"
              onClick={() => {
                setRequestType("service_booking");
                document.getElementById("service-booking-card")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {t.services.bookThisService}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                setRequestType("quote_request");
                document.getElementById("service-booking-card")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {t.services.getQuote}
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href={SITE_CONFIG.phoneHref}>
                <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                {t.common.callNow}
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a
                href={buildWhatsAppUrl(
                  `Hello Lapzone Systems Sales & Service, I would like to book "${service.name}".`
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
                {t.common.whatsappUs}
              </a>
            </Button>
          </div>

          {/* What's Included */}
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="font-display text-xl font-bold">{t.services.includedTitle}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {(service.included_items ?? []).map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Service FAQs */}
          {(service.service_faqs ?? []).length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-bold">{t.services.faqsTitle}</h2>
              <div className="space-y-3">
                {service.service_faqs.map((faq) => (
                  <div key={faq.q} className="rounded-2xl border bg-card p-4">
                    <h3 className="text-sm font-semibold">{faq.q}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Booking Request Card */}
        <div id="service-booking-card" className="lg:col-span-6">
          <div className="rounded-3xl border bg-card p-6 shadow-elevated sm:p-8">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">
                {requestType === "quote_request" ? "Request a Custom Quote" : t.services.bookingFormTitle}
              </h2>
              <div className="inline-flex rounded-xl bg-muted p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setRequestType("service_booking")}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    requestType === "service_booking" ? "bg-card shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Book visit
                </button>
                <button
                  type="button"
                  onClick={() => setRequestType("quote_request")}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    requestType === "quote_request" ? "bg-card shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Get quote
                </button>
              </div>
            </div>

            <BookingForm
              key={requestType}
              serviceId={service.id}
              requestType={requestType}
              itemName={service.name}
              defaultName={userProfile?.name || ""}
              defaultEmail={userProfile?.email || ""}
              defaultPhone={userProfile?.phone || ""}
              submitLabel={
                requestType === "quote_request" ? "Request quote" : t.services.bookThisService
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
