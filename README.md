# SarvaCart

SarvaCart is a complete, secure, premium Indian e-commerce marketplace built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **PostgreSQL (Neon)**, and **Drizzle ORM**.

> "Everything You Love, All in One Cart." — Powered by Shiv Udyog Samuh

## Database (Production)

**Neon PostgreSQL is the only production database.** Two connection strings are required:

- `DATABASE_URL` — Neon **pooled** connection string (runtime app connections, serverless-friendly).
- `DATABASE_URL_UNPOOLED` — Neon **direct/unpooled** connection string (schema migrations).

SSL is required (`sslmode=require`). Connection pooling is configured with a max of 10 connections and idle timeouts suited to serverless deployments.

## Database Migrations (Version-controlled)

Schema is defined in `src/db/schema.ts`. Migration SQL lives in `migrations/0001_initial.sql` and is tracked in `schema_migrations`.

```bash
npm run db:generate   # generate a new migration from schema changes (drizzle-kit)
npm run db:migrate    # apply migration files in order (scripts/migrate.mjs)
npm run db:seed       # idempotent seed (never deletes customers/orders/payments/products/inventory)
npm run db:studio     # open Drizzle Studio
npm run db:bootstrap-admin  # one-time secure admin bootstrap
npm run db:reset      # destructive reset (DEV ONLY, requires confirmation)
```

## Environment

Copy `.env.example` to `.env` and fill in real values. Never commit secrets.

Required:
- `DATABASE_URL`, `DATABASE_URL_UNPOOLED`
- `AUTH_SECRET` (≥32 chars), `OTP_HMAC_SECRET` (≥32 chars)
- `RESEND_API_KEY`, `EMAIL_FROM` (real OTP/transactional email)
- `NEXT_PUBLIC_APP_URL`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (image uploads)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_WEBHOOK_SECRET` (online payments — optional; COD works without them)
- `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` (one-time admin bootstrap)

Required env vars are validated at startup; missing optional integrations fail safely (e.g. online payments disabled with a clear message).

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env with your Neon credentials and secrets

# 3. Apply migrations
npm run db:migrate

# 4. Bootstrap the admin account (one-time; never hardcoded)
BOOTSTRAP_ADMIN_EMAIL=admin@sarvacart.com \
BOOTSTRAP_ADMIN_PASSWORD=<secure-password> \
npm run db:bootstrap-admin

# 5. Seed reference data (idempotent, safe)
npm run db:seed

# 6. Start dev server
npm run dev
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript type check |
| `npm run test` | Unit tests (node:test with --experimental-strip-types) |
| `npm run db:generate` | Generate migration (drizzle-kit) |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Idempotent seed |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:bootstrap-admin` | One-time secure admin bootstrap |
| `npm run db:reset` | Destructive dev reset (confirmation required) |

## Architecture Highlights

- **32 tables**: users, sessions, email_verification_otps, password_reset_tokens, categories, products, product_images, product_variants, addresses, serviceable_pincodes, carts, cart_items, wishlists, coupons, coupon_redemptions, orders, order_items, payments, order_status_history, inventory_logs, reviews, returns, return_items, refunds, notifications, admin_audit_logs, store_settings, banners, newsletter_subscribers, contact_messages, support_tickets.
- **Money**: PostgreSQL `NUMERIC` throughout; all financial totals computed server-side.
- **Auth**: JWT session cookie (`httpOnly`, `sameSite=lax`, secure in prod) + server-side `sessions` table for revocation; `bcryptjs` password hashing.
- **OTP**: `crypto.randomBytes` (never `Math.random`), HMAC-SHA256 with `OTP_HMAC_SECRET`, 5-min expiry, 60s resend cooldown, max 5 attempts, single-use, purpose-separated (verify vs reset).
- **Checkout**: atomic transaction with `SELECT ... FOR UPDATE` row locking, idempotent order creation, server-side price/stock/coupon/tax validation, stock restored exactly once on cancellation.
- **Payments**: COD (always works) + Razorpay server-side order creation and webhook signature verification with idempotency.
- **Images**: Cloudinary signed upload (secrets server-side only).
- **Admin**: separate `/admin/login`, role-protected routes/middleware, full catalog/order/customer/inventory/coupon/return/refund management, analytics, audit logs.
- **Security**: server-side authorization on every route/API, Zod validation, parameterized queries, XSS/CSRF considerations, secure headers, upload MIME/size validation, audit logs for sensitive admin operations.

## Testing

Unit tests run with Node's built-in test runner:

```bash
OTP_HMAC_SECRET=<secret> npm test
```

8 tests pass (OTP security + utils). Playwright E2E tests should be added against a staging database for the full checkout and admin workflows.

## Deployment

1. Provision a Neon PostgreSQL project; obtain `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
2. Set all environment variables on the deployment platform.
3. Run `npm run db:migrate` (migrations) and `npm run db:seed` (reference data).
4. Bootstrap admin via `npm run db:bootstrap-admin`.
5. Build: `npm run build`; start: `npm run start`.
6. Configure Razorpay webhook URL to `https://<your-domain>/api/payments/razorpay/webhook`.

## Brand

Brand: **SarvaCart** (orange `#FF6500`, blue `#0755B8`, navy `#071A36`). The authentic logo (`public/logo.svg`) is used across desktop/mobile, favicon, auth pages, footer, and admin. Tagline: "Everything You Love, All in One Cart." Powered by Shiv Udyog Samuh.
