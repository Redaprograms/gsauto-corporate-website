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

## Yard stock (stock list spreadsheet)

The cars come from the stock list exported from the dealer system: the newest `.xlsx` file in the project root whose name contains 车辆库存 or `inventory` (the import prints which file it read). Its 车源地 (Origin) column, when filled, is shown as the car's location; otherwise the car is shown at the Guangzhou yard. To add, change or remove cars:

1. Edit the spreadsheet: add a row, change a row, or delete it (status 已售 or 下架 also hides a car; 已订 shows it as Reserved).
2. Put photos in `inventory/photos/<Stock ID>/` (see the README there).
3. Run `npm run cars:import`, check the notes it prints, then rebuild and deploy.

The import (`scripts/import-cars.ts`) writes `src/data/stock/cars.generated.ts` and resized, metadata-free photos to `public/images/stock/`. It copies public fields only: floor prices, negotiation room, purchase dates, appraisers, plates and VINs are never read. For that reason the spreadsheet itself is not committed (see `.gitignore`).

Chinese brand, model and trim names are translated with `scripts/cars/dictionary.ts`. A car whose brand or model series is missing there is skipped until it is added; a missing trim is shown with an English trim built from the engine and gearbox. Cars without a stock ID, or with an ID already used by another car, get a temporary ID (`N` + row number) until one is added.

Prices are the online price (网络标价) in yuan, shown as the price at the car's location (EXW) with an approximate conversion to the visitor's currency.

## Updating vehicles

Catalog models (new cars sourced to order) are maintained in `src/data/vehicles/index.ts`. Each vehicle should use a stable slug and omit unverified prices, specifications, stock quantities and availability claims.

Add model photography under `public/images/vehicles/<slug>/` and reference those public paths in the vehicle record.

## Prices, auctions and parts

- **Vehicle prices**: add `price: { amount, currency: "USD", basis: "FOB", updatedAt }` to a vehicle in `src/data/vehicles/index.ts`. Without a price the site shows "Price on request". Prices are stored in US dollars; the currency switcher shows approximate conversions using daily rates from `/api/rates` (ExchangeRate-API, refreshed every 12 hours, no key needed).
- **Auction lots (Bid)**: add lots to `src/data/auctions/index.ts`. Lots appear between `opensAt` and `closesAt`; bids arrive as inquiries for the team to confirm (buyers have no accounts).
- **Parts & accessories (Mall)**: edit categories and products in `src/data/mall/index.ts`.
- **Sample data**: `SHOW_SAMPLE_DATA=true` fills the site with clearly labelled sample prices, lots and parts from `src/data/samples/` for design review. It is ignored when `SITE_INDEXABLE=true` and must never be enabled on the live site.

## Logo and icons

The logo files (`public/images/site/logo-mark.png`, `public/favicon.ico`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`) are built from the company's logo photo `assets/brand/gsauto-logo-original.jpg` with `node scripts/build-logo.mjs`. If GSAUTO supplies a vector logo (SVG, AI or PDF), export the same files from it instead.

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
