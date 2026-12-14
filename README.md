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

## Project folders

| Folder or file | What it is |
| --- | --- |
| `src/` | The website: pages (`src/app`), building blocks (`src/components`), data (`src/data`), company details (`src/content/company.ts`), the admin page (`src/app/admin`, `src/components/admin`, `src/lib/admin`) |
| `messages/` | The website's texts in each language (en, zh, fr, ar, ru) |
| `public/` | Images and icons served by the website. `public/images/stock/` and `public/images/stores/` are made by the import: never edit them by hand |
| `scripts/` | The import (`import-cars.ts`), publishing (`deploy.sh`), the admin password (`admin-password.mjs`), the server files (`server/`), the logo builder and the checks |
| `inventory/` | This computer's copy of car photos and old stock lists, for previews. Private, never uploaded |
| `assets/brand/` | The original logo photo |
| `tests/` | Automatic checks, run with `npm run test` |

## Running the site from VS Code

Open the `gsauto-corporate-website` folder itself in VS Code (`File > Open Folder…`), not its parent folder, so VS Code finds the tasks.

- **`Cmd+Shift+B`** runs **Website: update from Excel and start** (`npm run site`): a preview on this computer at `http://localhost:3002`, with the cars from the newest stock list (`.xlsx`) in the project folder and the photos in `inventory/photos/`. The live website does not use these: its cars are edited on the admin page.
- `Terminal > Run Task… > Website: start (no rebuild)` serves the last build without reading anything new.
- If the site is already running, VS Code asks what to do: choose **Terminate Task** and it restarts.
- Stop the site by clicking in its terminal and pressing **Control+C** (not Command+C), or with the bin icon of the terminal panel. "Address already in use" means the site is already running on port 3002.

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

## Cars, stores, news, bids and mall: the admin page

The yard's cars, the stores (dealers at the base), the news, the auction lots, the mall products and the shipments are edited in a browser, on the website's admin page: **[https://auto.gs.cn/admin](https://auto.gs.cn/admin)**, with one password. It works from any computer or phone; nothing needs to be installed. The page is in Chinese and English.

- **车辆 Cars**: add a car, change it (price, status…), add its photos (cover first; iPhone HEIC works), or delete it. A sold car is set to **已售 Sold**: it leaves the website but stays in the list. New stock IDs continue after the highest one (A0218, A0219…).
- **门店 Stores**: add or edit a store (names and description in Chinese and English, optionally French, Arabic, Russian), its logo, cover photo and photos, the Verified badge, its own contacts (phone, WhatsApp, email, WeChat ID and QR code: its page shows them instead of GSAUTO's), the order on the Stores page, or hide it. Each car's store is chosen on the car.
- **新闻 News**: write an article (title, summary, text; category and date) and add its photos (the first is the cover). Its web address comes from the English title.
- **竞拍 Bids**: add an auction lot (name, starting bid in US dollars, opening and closing time in China time, condition, location, notes) and its photos, or link it to a stock car (its photos and details are used). The Bid page lists a lot between those times; bids arrive as inquiries.
- **商城 Mall**: add a product (charger, spare part…: name, category, unit price in US dollars or "on request", minimum order, brand, part number, models it fits, description) and its photos. Each product has its own page with an inquiry and a WhatsApp button.
- **询价 Inquiries**: every inquiry and bid sent from the website, newest first (the tab shows how many wait for an answer). Each is kept on the server even when the email could not be sent; mark it **已处理 Handled** once answered, or delete it (kept 90 days in the trash).
- **发货 Shipments**: one record per shipment (customer, cars, ship name and IMO number, container, B/L, ports, departure and estimated arrival, status, a note for the buyer, an internal note, the buyer's language). Each gets a tracking number (GS-XXXX-XXXX); **复制链接 Copy link** gives the link to send the buyer. Buyers type the number on the **Tracking** page (`/track`, in the main menu) and see the status, dates, a timeline, the tracking history (a line is added at each change of status or current location), a world map with the route and the ship's position estimated from the dates (when both ports are in `src/lib/shipment/ports.ts`; the admin form says if a port is on the map), a link to the ship's live position on VesselFinder (free, from the IMO number) and a Download PDF button (the browser's print window). Changes show at once, without rebuilding. **GS-EXAMPLE** shows a demonstration shipment that is always at sea (its dates move with today's), linked as "See an example" on the page. The map is drawn by the website itself from Natural Earth's public-domain outlines (`public/images/maps/world.svg`, made by `scripts/build-world-map.ts`); no outside map service is used. The customer name and the internal note are never shown; VINs and an arrival before the departure are refused.
- **公司信息 Company**: the company's WhatsApp, phone, email and WeChat ID (header, footer, Contact page and WhatsApp buttons), its WeChat QR code, and the figures on the home and About pages (vehicles exported per month, yard area, plate service stations). Emptying a field brings back the value written in `src/content/company.ts`.
- **设置 Settings**: download every car as a spreadsheet; import a stock list exported to Excel (same stock ID = updated, new ID = added, other cars unchanged; private columns are never read); change the password.

Every change rebuilds the website on the server by itself (2–4 minutes; the site stays online). The bar at the top says when it is done, and lists anything to fix.

**What is public:** everything typed on the admin page is shown on the website. Never enter floor prices (销售底价), negotiation room, plates, VINs, purchase dates or people's names, and never upload the VIN nameplate photo (车辆识别代号), people, or screenshots with text.

**English names:** cars are typed in Chinese. Brands and models in `src/lib/stock/dictionary.ts` get their English name automatically; for a new one the form asks for it once (it is then used for every car of that model). Empty technical fields (powertrain, gearbox, body type…) are worked out from the name; the form shows the guess and lets you change it.

**Where it is kept (server):** `/srv/gsauto/data/` holds `cars.json`, `stores.json`, `photos/<stock ID>/`, `store-photos/<store>/`, `company.json` and `company-photos/`, the inquiries (`inquiries/<reference>.json`), the shipments (`shipments.json`), a copy of the previous version before every change (`history/`), and deleted cars' and stores' photos for 90 days (`trash/`). The import (`scripts/import-cars.ts`) turns them into `src/data/stock/cars.generated.ts`, `src/data/stores.generated.ts`, `src/data/content.generated.ts`, `src/data/company.generated.ts` and the website photos.

**Inquiry emails:** the inquiry form also emails each inquiry through the company mailbox (Exmail SMTP, settings in `/etc/gsauto/env`). Its password is set with `bash scripts/mail-password.sh` (typed hidden, straight to the server). Without it, inquiries still arrive on the admin page.

**Password:** set the first one from this computer with `Terminal > Run Task… > Website: set the admin password` (`npm run admin:password`), then change it on the admin page. Forgotten, without this computer: in the Tencent Cloud console press 登录 on the server and run `sudo node /srv/gsauto/app/scripts/admin-password.mjs --on-server`.

**Example stores** ("Example Store 1–4") only appear on preview copies (`SHOW_SAMPLE_DATA=true`), never on the live site; they are in `src/data/stores.ts`.

## Updating vehicles

Catalog models (new cars sourced to order) are maintained in `src/data/vehicles/index.ts`. Each vehicle should use a stable slug and omit unverified prices, specifications, stock quantities and availability claims.

Add model photography under `public/images/vehicles/<slug>/` and reference those public paths in the vehicle record.

## Prices, auctions and parts

- **Vehicle prices**: add `price: { amount, currency: "USD", basis: "FOB", updatedAt }` to a vehicle in `src/data/vehicles/index.ts`. Without a price the site shows "Price on request". Prices are stored in US dollars; the currency switcher shows approximate conversions using daily rates from `/api/rates` (ExchangeRate-API, refreshed every 12 hours, no key needed).
- **Auction lots (Bid)**: add lots to `src/data/auctions/index.ts`. Lots appear between `opensAt` and `closesAt`; bids arrive as inquiries for the team to confirm (buyers have no accounts).
- **Parts & accessories (Mall)**: edit categories and products in `src/data/mall/index.ts`.
- **Sample data**: `SHOW_SAMPLE_DATA=true` fills the site with clearly labelled sample prices, lots and parts from `src/data/samples/` for design review. It is ignored when `SITE_INDEXABLE=true` and must never be enabled on the live site.

## Logo and icons

The logo files (`public/images/site/logo-mark.png`, `public/favicon.ico`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`) are built from the company's logo photo `assets/brand/gsauto-logo-original.jpg` with `node scripts/build-logo.mjs`. If GSAUTO supplies a vector logo (SVG, Illustrator or PDF), export the same files from it instead.

## Updating translations

English is the source locale. Draft translations for Simplified Chinese, French, Arabic and Russian are in `messages/`. Native-speaker review is required before launch.

Locales are registered in `src/i18n/locales.ts`. `npm run i18n:check` verifies that every language has every key, valid ICU syntax (including plural forms) and the same `{placeholders}` as English. Vehicle descriptions are translated in each vehicle's `translations` field in `src/data/vehicles/index.ts`.

## Inquiry delivery

The API route is `src/app/api/inquiry/route.ts`. Configure at least one server-side transport in `.env.local`:

- SMTP
- Resend
- Webhook

The form never reports success until a configured transport succeeds. It is rate-limited and protected by a honeypot and submission-time check.

## Publishing (the live server)

The website runs on a Tencent Cloud Lighthouse server in Hong Kong (`43.161.206.169`, Ubuntu). nginx receives visitors and passes them to the site, which restarts by itself after a reboot (`gsauto` service).

**Cars, stores, news, lots, products and photos** are changed on the admin page (see above): the server rebuilds the website by itself.

**Code changes** (texts, design, features) made in this project: `Terminal > Run Task… > Website: publish code to the server` in VS Code (`npm run deploy`). It copies the project to the server (never the cars, stores, photos, stock lists or `.env` files), rebuilds and restarts it (2–4 minutes), and says when it is online.

- Connecting uses the key `~/.ssh/gsauto_server` on this Mac (its public half is on the server). Another computer needs its own key added to the server.
- The server's settings (site address, email sending, `SITE_INDEXABLE`) are in `/etc/gsauto/env` on the server, not in the project.
- A VPN on this computer must let `43.161.206.169` connect directly (V2Box: Route Settings, a rule with that address in the **IP** field, outbound **direct**).
- The website is at **https://auto.gs.cn**. At Xinnet (where the domain is managed), the records `@` and `www` of auto.gs.cn are **A** records to `43.161.206.169`. The Lighthouse firewall (Tencent Cloud console → the server → 防火墙) allows ports 22, 80 and 443. The free Let's Encrypt certificate renews by itself; every visitor is sent to `https://auto.gs.cn` (also from http, www and the IP address). If the server or the domain ever changes, point the DNS to the new server, open port 443 and run on it `sudo bash /srv/gsauto/app/scripts/server/enable-https.sh --email <company email> --launch`.
