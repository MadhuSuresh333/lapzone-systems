# Lapzone Systems Sales & Service — “We’re Ready to Serve.”

Production-ready Next.js (App Router) + TypeScript + Tailwind CSS + Supabase platform for **Lapzone Systems Sales & Service** — selling desktops, laptops, upgrades, and accessories alongside certified repair, upgrade, custom build, and end-to-end IT support services, with English and Tamil (`EN / தமிழ்`) bilingual UI, light/dark themes, customer portal, and role-protected admin dashboard.

---

## Vision & Mission (Displayed on Site)

- **Slogan / Motto:** *“We’re Ready to Serve.”*
- **Vision:** To become the one place seller of Desktop, Laptop and their related accessories with end-to-end solution provider in meeting the customers’ requirements by using latest technologies — and the leading marketer of Desktop, Laptop and their related products in the world.
- **Mission:** It is the mission of Lapzone Systems Sales & Service to provide Desktop, Laptop & enthusiasts with related products and knowledge that fulfill their wants and needs at the right price. Our friendly, knowledgeable & professional staff will help inspire, educate & problem-solve for our customers, delivering good products and better services at best quality for higher customer satisfaction at lower cost.

---

## Architecture

- **Frontend & SSR (`src/app/`)**: Next.js 15 App Router with React 19, Tailwind CSS, custom accessible UI primitives, `next/font` (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono`), `next/image`, and Framer Motion (`useReducedMotion` respected).
- **Database, Auth & Storage (`supabase/migrations/`)**:
  - 13 Postgres tables (`profiles`, `categories`, `products`, `product_images`, `services`, `reviews`, `wishlist`, `notify_requests`, `bookings`, `tickets`, `ticket_messages`, `feedback`, `faqs`) plus `approved_testimonials` view.
  - Row Level Security (RLS) enabled on every table; role escalation guard trigger on `profiles`; sequence-backed `HC-XXXXX` ticket and `BK-XXXXX` booking reference triggers.
  - Three Supabase Storage buckets: `product-images` (public), `feedback-photos` (public), and `ticket-attachments` (private, signed URLs).
- **Server-Side Security (`src/app/api/`)**:
  - Every API route validates input with Zod (`src/lib/validators.ts`), enforces sliding-window IP rate limits (`src/lib/rate-limit.ts`), and checks honeypot fields on public forms.
  - `SUPABASE_SERVICE_ROLE_KEY` is restricted to server-only helpers (`src/lib/supabase/admin.ts`).
  - `/admin` and `/api/admin/*` verify `profile.role === 'admin'` on the server (`requireAdminServer()`).
- **Transactional Email (`src/lib/email.ts`)**: Resend integration for booking confirmations, ticket confirmations, and automated back-in-stock alerts. Skips gracefully when `RESEND_API_KEY` is unset.

---

## Environment Variables

Copy `.env.example` to `.env.local` (for `vercel dev`) and configure the same keys in Vercel Project Settings:

| Variable | Scope | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public | Deployed HTTPS base URL (e.g. `https://lapzone-systems.vercel.app`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase service role key (never expose to client) |
| `RESEND_API_KEY` | Server-only | Optional Resend API key; skips email sending gracefully if blank |
| `RESEND_FROM_EMAIL` | Server-only | Verified sender address for Resend |
| `BUSINESS_NOTIFICATION_EMAIL` | Server-only | Inbox receiving new booking & ticket alerts |
| `ADMIN_EMAIL` | Seed script | Admin account email created by `npm run seed` |
| `ADMIN_PASSWORD` | Seed script | Admin account password (min 8 chars) used by `npm run seed` |
| `ADMIN_NAME` | Seed script | Display name for the seeded admin profile |

---

## How to Add Products and Services

### Option 1: Admin Dashboard (`/admin`)
1. Sign in at `/login` with your admin account and open `/admin`.
2. **Products tab**: Fill out Name, SKU, Category, Price (INR), Stock, Summary, Description, Specs JSON, and either paste an image URL or upload an image directly to Supabase Storage (`product-images`).
   - Raising a product's stock from `0` to `> 0` automatically emails all pending `notify_requests` subscribers for that product and marks their alerts as `sent`.
3. **Services tab**: Add service name, Tamil title, starting price (INR), duration label, service areas, description, and included checklist items (one per line).

### Option 2: Seed Script (`scripts/seed.ts`)
Run `npm run seed` after setting environment variables in `.env.local` or your shell. The script is idempotent and uploads generated PNG product images into Supabase Storage.

---

## How to Rotate Keys

1. **Supabase Keys (`anon` / `service_role`)**:
   - Rotate in Supabase Dashboard → *Project Settings* → *API*.
   - Update `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel (`vercel env add ... production`) and redeploy (`vercel --prod`).
2. **Resend API Key**:
   - Revoke and regenerate in Resend Dashboard → *API Keys*, update `RESEND_API_KEY` in Vercel, and redeploy.
3. **Admin Password**:
   - Update via Supabase Auth password reset on `/login` ("Forgot password?") or Supabase Dashboard → *Authentication* → *Users*.

---

## Replace Before Launch

The following placeholder contact details were created for **Lapzone Systems Sales & Service** in `src/lib/site-config.ts`, `src/lib/email.ts`, and `.env.example`. Replace them with your real details before promoting to customers:

- [ ] **Showroom / Service Center Address & Service Areas**: `No. 42, Sardar Patel Road, Adyar, Chennai 600020, Tamil Nadu` (`src/lib/site-config.ts`)
- [ ] **Google Maps Link**: `https://maps.google.com/?q=Adyar,Chennai,Tamil+Nadu,India` (`src/lib/site-config.ts`)
- [ ] **Phone Number**: `+91 44 2441 8890` (`src/lib/site-config.ts`)
- [ ] **WhatsApp Number**: `+91 98401 55210` (`src/lib/site-config.ts`)
- [ ] **Support & Notification Email**: `support@lapzonesystems.in` (`src/lib/site-config.ts`, `.env.example`)
- [ ] **Social Handles**: Instagram & YouTube URLs (`src/lib/site-config.ts`)
- [ ] **Product & Service Photography**: Replace seeded geometric PNGs in Admin Dashboard (`/admin` → *Products*) with real desktop, laptop, and service photos.
- [ ] **Domain & Sender Email**: Set `RESEND_API_KEY` and verify your sending domain in Resend; optionally bind a custom domain in Vercel and update `NEXT_PUBLIC_SITE_URL` + Supabase Auth Redirect URLs.
