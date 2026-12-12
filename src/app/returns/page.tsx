import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Returns & Warranty Policy",
  description: `Returns, replacements, and service workmanship warranty for ${SITE_CONFIG.brandName}.`,
};

export default function ReturnsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">Returns &amp; Warranty Policy</h1>
      <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        <p>
          Unused, unopened desktops, laptops, components, and accessories can be returned or exchanged within 7 days of delivery. Sealed RAM, NVMe drives, and power accessories are eligible for instant replacement if defective or damaged in transit.
        </p>
        <p>
          Every installation and repair performed by {SITE_CONFIG.brandName} technicians carries a 30-day workmanship guarantee. Raise a return or warranty ticket anytime on our{" "}
          <a href="/support" className="font-semibold text-primary underline">
            Support page
          </a>{" "}
          or call {SITE_CONFIG.phoneDisplay}.
        </p>
      </section>
    </div>
  );
}
