export const SITE_CONFIG = {
  brandName: "Lapzone Systems Sales & Service",
  shortName: "Lapzone",
  slogan: "We’re Ready to Serve.",
  tagline: "Desktops, Laptops, Accessories & End-to-End IT Solutions",
  vision:
    "To become the one place seller of Desktop, Laptop and their related accessories with end-to-end solution provider in meeting the customers’ requirements by using latest technologies — and the leading marketer of Desktop, Laptop and their related products in the world.",
  missionPrimary:
    "It is the mission of Lapzone Systems Sales & Service to provide Desktop, Laptop & enthusiasts with related products and knowledge that fulfill their wants and needs at the right price. Our friendly, knowledgeable & professional staff will help inspire, educate & problem-solve for our customers.",
  missionSecondary:
    "Our aim is to deliver good products and better services at best quality in expectations of higher customer satisfaction at lower cost.",
  description:
    "Shop desktops, laptops, upgrades, and accessories or book certified repair, SSD/RAM upgrade, custom PC build, and IT support services across Greater Chennai. We’re Ready to Serve.",
  location: "Chennai, Tamil Nadu, India",
  serviceArea:
    "Adyar, T. Nagar, Guindy, Velachery, Mylapore, Anna Nagar, OMR, Tambaram & Greater Chennai",
  phoneDisplay: "+91 44 2441 8890",
  phoneHref: "tel:+914424418890",
  whatsappNumber: "919840155210",
  whatsappDisplay: "+91 98401 55210",
  email: "support@lapzonesystems.in",
  hours: "Mon – Sat: 9:30 AM – 8:00 PM IST • Sun: Priority Service Pickup",
  address: "No. 42, Sardar Patel Road, Adyar, Chennai 600020, Tamil Nadu",
  mapUrl: "https://maps.google.com/?q=Adyar,Chennai,Tamil+Nadu,India",
  social: {
    instagram: "https://instagram.com/lapzonesystems",
    youtube: "https://youtube.com/@lapzonesystems",
  },
  currency: "INR",
  locale: "en-IN",
} as const;

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "";
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildWhatsAppUrl(customMessage?: string): string {
  const defaultMsg =
    "Hello Lapzone Systems Sales & Service, I would like assistance with a desktop, laptop, accessory, or repair service.";
  const text = encodeURIComponent(customMessage || defaultMsg);
  return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${text}`;
}

export function getAvailabilityMeta(stock: number, lowStockThreshold = 5) {
  if (stock <= 0) {
    return {
      status: "out_of_stock" as const,
      labelEn: "Out of stock",
      labelTa: "கையிருப்பில் இல்லை",
      tone: "destructive" as const,
    };
  }
  if (stock <= lowStockThreshold) {
    return {
      status: "low_stock" as const,
      labelEn: `Only ${stock} left`,
      labelTa: `${stock} மட்டுமே உள்ளன`,
      tone: "warning" as const,
    };
  }
  return {
    status: "in_stock" as const,
    labelEn: "In stock",
    labelTa: "கையிருப்பில் உள்ளது",
    tone: "success" as const,
  };
}
