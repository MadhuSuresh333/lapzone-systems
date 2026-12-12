import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy policy for ${SITE_CONFIG.brandName}.`,
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">
        Last updated: December 2026 • {SITE_CONFIG.brandName} ({SITE_CONFIG.location})
      </p>
      <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          We collect only the contact, address, and enquiry information required to fulfil product enquiries, schedule technician visits in Greater Chennai, send restock notifications you request, and resolve support tickets.
        </p>
        <p>
          Authentication and database records are protected with Row Level Security so customers can only view and edit their own account rows. We never sell or rent customer contact numbers or emails to third parties.
        </p>
        <p>
          To request data deletion or update notification settings, visit your Account page or write to{" "}
          <a href={`mailto:${SITE_CONFIG.email}`} className="font-semibold text-primary underline">
            {SITE_CONFIG.email}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
