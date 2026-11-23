# GSAUTO Corporate Website

A multilingual Next.js corporate website for Guangsheng Automobile Supply Chain (Guangzhou) Co., Ltd.

## Requirements

- Node.js 20.9 or newer
- npm

## Installation

```bash
npm install
cp .env.example .env.local
npm run dev
```

The local development URL is `http://localhost:3000`.

## Validation

```bash
npm run content:check
npm run i18n:check
npm run lint
npm run typecheck
npm run test
npm run build
npm run check
```

## Updating vehicles

Vehicle records are maintained in `src/data/vehicles/index.ts`. Each vehicle should use a stable slug and omit unverified prices, specifications, stock quantities and availability claims.

Add model photography under `public/images/vehicles/<slug>/` and reference those public paths in the vehicle record.

## Updating translations

English is the source locale. Draft translations for Simplified Chinese, French, Arabic and Russian are in `messages/`. Native-speaker review is required before launch.

Locales are registered in `src/i18n/locales.ts`. `npm run i18n:check` verifies that every language has every key, valid ICU syntax (including plural forms) and the same `{placeholders}` as English. Vehicle descriptions are translated in each vehicle's `translations` field in `src/data/vehicles/index.ts`.

## Inquiry delivery

The API route is `src/app/api/inquiry/route.ts`. Configure at least one server-side transport in `.env.local`:

- SMTP
- Resend
- Webhook

The form never reports success until a configured transport succeeds. It is rate-limited and protected by a honeypot and submission-time check.

## Deployment

Use a Next.js-compatible host such as Vercel. Set `NEXT_PUBLIC_SITE_URL=https://auto.gs.cn` and `SITE_INDEXABLE=true` only for the approved production deployment.

Do not change DNS or deploy over the existing domain until GSAUTO approves visual QA and the new deployment.
