import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="border-t bg-card pb-24 pt-12 text-card-foreground md:pb-12">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <h2 className="font-display text-xl font-bold">{SITE_CONFIG.brandName}</h2>
          <p className="text-xs font-semibold text-primary">“{SITE_CONFIG.slogan}”</p>
          <p className="text-sm text-muted-foreground">{SITE_CONFIG.tagline}</p>
          <p className="text-xs text-muted-foreground">{SITE_CONFIG.serviceArea}</p>
        </div>

        <div className="space-y-2.5 text-sm">
          <h3 className="font-semibold">Contact &amp; Hours</h3>
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{SITE_CONFIG.address}</span>
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <a href={SITE_CONFIG.phoneHref} className="hover:text-foreground hover:underline">
              {SITE_CONFIG.phoneDisplay}
            </a>
          </p>
          <p className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <a href={`mailto:${SITE_CONFIG.email}`} className="hover:text-foreground hover:underline">
              {SITE_CONFIG.email}
            </a>
          </p>
          <p className="flex items-start gap-2 text-muted-foreground">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{SITE_CONFIG.hours}</span>
          </p>
          <a
            href={SITE_CONFIG.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            View Showroom &amp; Service Centre on Map <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        <div className="space-y-2 text-sm">
          <h3 className="font-semibold">Explore</h3>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link href="/products" className="hover:text-foreground">All Products</Link></li>
            <li><Link href="/services" className="hover:text-foreground">Home Services</Link></li>
            <li><Link href="/compare" className="hover:text-foreground">Compare Products</Link></li>
            <li><Link href="/feedback" className="hover:text-foreground">Customer Feedback</Link></li>
            <li><Link href="/support" className="hover:text-foreground">Complaints &amp; Ticket Tracking</Link></li>
            <li><Link href="/account" className="hover:text-foreground">My Account</Link></li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <h3 className="font-semibold">Policies &amp; Connect</h3>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
            <li><Link href="/returns" className="hover:text-foreground">Returns &amp; Warranty Policy</Link></li>
            <li>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                WhatsApp Support ({SITE_CONFIG.whatsappDisplay})
              </a>
            </li>
            <li>
              <a
                href={SITE_CONFIG.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href={SITE_CONFIG.social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground"
              >
                YouTube Tech Guides
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-start justify-between gap-2 border-t px-4 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6">
        <p>© {new Date().getFullYear()} {SITE_CONFIG.brandName}. All rights reserved.</p>
        <p>Prices in INR (₹) inclusive of GST • Serving Greater Chennai</p>
      </div>
    </footer>
  );
}
