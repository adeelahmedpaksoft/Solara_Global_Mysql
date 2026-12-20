# Solara Global – Investment Platform

Public website → Investment checkout (plan + payment method) → automatic investor account → Investor Portal → Admin Control Panel.

- `apps/web` – Next.js 15 (App Router) + Tailwind website, investor portal and admin panel
- `apps/api` – Express 5 + MySQL (mysql2) REST API (also used later by the iOS/Android app)

## Quick start

1. Install Node 20+ and MySQL 8 (or MariaDB 10.6+), and create an empty database (for example `CREATE DATABASE solara_global CHARACTER SET utf8mb4;`).
2. From this folder: `npm install`
3. `cp apps/api/.env.example apps/api/.env` (edit the `DB_*` lines to match your MySQL) and `cp apps/web/.env.example apps/web/.env.local`
4. `npm run seed` – creates the admin and (in development) a demo investor with sample content
5. `npm run dev` – website http://localhost:3000, API http://localhost:4000

Seeded logins (change before going live):

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | ChangeMe!12345 |
| Demo investor | investor@example.com | Investor12345 |

Admin panel: `/admin` · Investor portal: `/portal` · Login: `/login`

## Payments

There is no card payment. Checkout registers the investment (status **processing**), creates the investor account with limited access, and emails the agreement and a set-password link. After you receive the money (wire, crypto, Western Union, MoneyGram, Remitly, Xoom) open **Admin → View Transactions → Confirm payment**: the plan starts, the payout date is set and the investor is emailed.

Important variables: `MIN_INVESTMENT=507`, `SUPPORT_EMAIL=info@solaraglobal.us`. Optional on Vercel: `ANTHROPIC_API_KEY` for the AI assistant (without it, it answers from the FAQ).

## Email

Without SMTP settings, emails (set-password link, welcome, reset) are printed in the API console. Set `SMTP_HOST/PORT/USER/PASS/FROM` for real delivery.

## Editing content

All website text lives in `apps/web/src/content/site.ts`. Everything marked **PLACEHOLDER** (team, figures, legal pages, contact details, social links) must be replaced with the client's real, lawyer-approved content. The text and illustrations are original, not copied from smartplus.inc.

## Before going live

- Replace all `JWT_*` secrets with long random values; set `NODE_ENV=production`, `WEB_URL`, a strong `ADMIN_PASSWORD`
- Host uploads (`apps/api/uploads`) on persistent/private storage and back them up
- Have a securities/investment lawyer review the checkout confirmations, agreement template and risk wording
- Serve over HTTPS

## Security features

bcrypt passwords, short-lived JWT in httpOnly cookies (Bearer tokens also accepted for mobile), refresh rotation, lockout after 5 failed logins, rate limiting, helmet, zod validation, private files only through authenticated endpoints, audit log, CSV formula-injection guard.

## Mobile apps

Not built yet. Recommended next step: Expo (React Native) app using this same API with Bearer tokens.

## Note

The API was verified with typecheck and a stubbed-database test run (auth, roles, lockout, checkout validation, CSV, PDF). The MySQL version was tested end-to-end against a real MySQL-compatible server (84 checks: checkout, passwords, lock-out, payments, referrals, payouts, files, exports). Email sending (SMTP / Resend) was not exercised, so test that on your host.
