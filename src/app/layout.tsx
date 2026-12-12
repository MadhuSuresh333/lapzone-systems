import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers";
import { SiteHeader } from "@/components/header";
import { SiteFooter } from "@/components/footer";
import { MobileCtaBar } from "@/components/mobile-cta-bar";
import { SystemBanners } from "@/components/system-banners";
import { SITE_CONFIG, getSiteUrl } from "@/lib/site-config";
import { getCurrentUserAndProfile } from "@/lib/supabase/server";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.slogan}`,
    template: `%s | ${SITE_CONFIG.brandName}`,
  },
  description: SITE_CONFIG.description,
  keywords: [
    "Lapzone Systems Sales and Service",
    "desktop sales Chennai",
    "laptop repair Chennai",
    "custom PC build",
    "NVMe SSD RAM upgrade",
    "laptop accessories",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: SITE_CONFIG.brandName,
    title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.brandName,
    description: SITE_CONFIG.description,
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userEmail: string | null = null;
  let userName: string | null = null;
  let userRole: "customer" | "admin" | null = null;

  try {
    const auth = await getCurrentUserAndProfile();
    userEmail = auth.user?.email ?? null;
    userName = auth.profile?.full_name ?? null;
    userRole = auth.profile?.role ?? null;
  } catch {
    // Allow rendering static/system pages cleanly if env vars are not yet configured during build
  }

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kaveri_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppProviders>
          <SystemBanners />
          <SiteHeader userEmail={userEmail} userName={userName} userRole={userRole} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <MobileCtaBar />
        </AppProviders>
      </body>
    </html>
  );
}
