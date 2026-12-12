"use client";

import Link from "next/link";
import { Phone, MessageCircle, ClipboardList } from "lucide-react";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/lib/site-config";
import { useApp } from "./providers";

export function MobileCtaBar() {
  const { t } = useApp();

  return (
    <div
      aria-label="Quick contact actions"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 px-3 py-2 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
        <a
          href={SITE_CONFIG.phoneHref}
          className="flex items-center justify-center gap-1.5 rounded-xl border bg-background px-2 py-2.5 text-xs font-semibold text-foreground hover:bg-muted"
        >
          <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>{t.mobileBar.call}</span>
        </a>
        <a
          href={buildWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-success px-2 py-2.5 text-xs font-semibold text-success-foreground hover:opacity-95"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t.mobileBar.whatsapp}</span>
        </a>
        <Link
          href="/services#book"
          className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-2 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          <span>{t.mobileBar.enquire}</span>
        </Link>
      </div>
    </div>
  );
}
