import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of service for ${SITE_CONFIG.brandName}.`,
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">
        {SITE_CONFIG.brandName} • {SITE_CONFIG.address}
      </p>
      <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          All product prices are listed in Indian Rupees (INR ₹) inclusive of applicable GST unless otherwise noted. Service starting prices cover standard inspection and labour within Greater Chennai; any replacement spare parts are quoted upfront before installation.
        </p>
        <p>
          Appointment slots are confirmed by phone or WhatsApp before technician dispatch. Rescheduling is free up to 4 hours prior to the slot.
        </p>
      </section>
    </div>
  );
}
