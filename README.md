# Pristine Fashion Closet

> **Fashion too clean to be unseen.**  
> Production Next.js 15 men's fashion e-commerce storefront and authenticated admin dashboard for **Pristine Fashion Closet** (Est. 2017 · Lekki, Lagos).

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS + Lucide Icons
- **Database & ORM:** PostgreSQL (Supabase) + Prisma ORM
- **Authentication & RBAC:** Supabase Auth (`SUPER_ADMIN` / `STAFF` + optional TOTP MFA)
- **Payments:** Paystack (server-side initialization, 15-minute `RESERVATION_HOLD`, timing-safe `HMAC-SHA512` webhook) + WhatsApp-Assisted Checkout (`ORD-WA-XXXX`)
- **Media CDN:** Cloudinary signed admin uploads (`JPG`, `PNG`, `WebP`, `AVIF`)
- **Transactional Email:** Resend (primary) + Nodemailer SMTP adapter
- **Monitoring:** Sentry (optional via `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`)
- **Testing:** Vitest

---

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `CLOUDINARY_*`, `RESEND_API_KEY`, and `CRON_SECRET` (see `.env.example` for descriptions).

3. **Push database schema & seed initial data**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Provision initial Owner (`SUPER_ADMIN`) account**
   ```bash
   ADMIN_EMAIL="owner@pristinefashioncloset.com" ADMIN_PASSWORD="your-strong-password" ADMIN_NAME="Owner" npm run db:create-admin
   ```

5. **Run development server**
   ```bash
   npm run dev
   ```
   - Storefront: `http://localhost:3000`
   - Admin Login: `http://localhost:3000/admin/login`
   - Admin Dashboard: `http://localhost:3000/admin`

---

## Verification Scripts

```bash
npm run typecheck   # TypeScript check (tsc --noEmit)
npm test            # Vitest unit & security tests
npm run lint        # ESLint
npm run build       # Prisma generate + Next.js production build
```

---

## Production Notes

- **Paystack Webhook:** Register `https://pristinefashioncloset.com/api/webhooks/paystack` in your Paystack dashboard.
- **Inventory Hold Cleanup:** Trigger `POST /api/cron/release-holds` every 5 minutes with header `Authorization: Bearer <CRON_SECRET>` (e.g., via Supabase `pg_cron` or an external cron scheduler) to release expired 15-minute checkout holds.
- **Price Visibility Security:** Products with `isPriceVisible = false` are redacted on the server before reaching public storefront components and blocked from cart/checkout APIs.
