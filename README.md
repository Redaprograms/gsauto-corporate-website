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
| `车辆库存_广盛二手车城.xlsx` | The stock list: the cars on the website. Private, never uploaded |
| `inventory/photos/` | Car photos, one folder per stock ID. Private originals |
| `inventory/excel-backups/` | Earlier copies of the stock list. Private |
| `src/` | The website: pages (`src/app`), building blocks (`src/components`), data (`src/data`), company details (`src/content/company.ts`) |
| `messages/` | The website's texts in each language (en, zh, fr, ar, ru) |
| `public/` | Images and icons served by the website. `public/images/stock/` is made by the import: never edit it by hand |
| `scripts/` | The stock import (`import-cars.ts`), the Chinese → English car names (`cars/dictionary.ts`), the logo builder and the checks |
| `assets/brand/` | The original logo photo |
| `tests/` | Automatic checks, run with `npm run test` |

## Running the site from VS Code

Open the `gsauto-corporate-website` folder itself in VS Code (`File > Open Folder…`), not its parent folder, so VS Code finds the tasks.

- **`Cmd+Shift+B`** runs **Website: update from Excel and start** (`npm run site`): it reads the stock list and the car photos, rebuilds the site, and serves it at `http://localhost:3002`. Wait for "Ready" in the terminal, then open the address. Use it after any change.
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

## Yard stock: managed from the Excel file

The cars on the website come from the stock list `车辆库存_广盛二手车城.xlsx` in the project folder (the import reads the newest `.xlsx` in the project folder whose name contains 车辆库存 or `inventory`, and prints which one). Backups of the list are kept in `inventory/excel-backups/`. **Each row is one car.** The spreadsheet is private: it is never committed (see `.gitignore`).

### Changing the stock

1. Edit the Excel file and save it:
   - **Add a car**: add a row above the totals row (合计 / 平均). Copying an existing car's row and changing it is the easiest way.
   - **Change a car**: edit its row (price, mileage, status…).
   - **Remove a car**: delete its row, or set its status to 已售 (sold) or 下架 (hidden).
2. Press `Cmd+Shift+B` in VS Code (choose **Terminate Task** if the site is running).
3. Read the terminal: it lists any row it could not use, and why. The site keeps working with the other cars.

### What a row needs

| Column | Needed? | Notes |
| --- | --- | --- |
| 品牌 Brand | **Required** | e.g. 比亚迪 |
| 车型 / 配置 Model & Trim | **Required** | Model, year, trim: e.g. `元UP 2024款 401KM 活力版` |
| 年款 Model Year | **Required** | e.g. 2024 |
| 表显里程 Mileage (万公里) | **Required** | 1.5 = 15,000 km |
| 库存状态 Status | **Required** | 在厅 / 在库 = on sale, 已订 = shown as Reserved, 已售 / 下架 = not shown |
| 车辆编号 Stock ID | Recommended | Without one (or if used twice) the car gets a temporary ID, `N` + row number, and its web address changes once an ID is added. New IDs continue after the highest one (A0218, A0219…) |
| 网络标价 Online Price (万元) | Recommended | Empty: "Price on request". Shown in yuan at the car's location (EXW) with an approximate conversion to the visitor's currency |
| 上牌日期, 出厂日期, 排量, 排放标准 / 能源, 新车指导价, 车源地 | Optional | Shown when filled. 车源地 (Origin) is the car's location, otherwise the Guangzhou yard |
| VIN, 车牌, 销售底价, 议价空间, 采购日期, 评估师 | **Never shown** | The import never reads these columns |

Brand, model and trim names are translated with `scripts/cars/dictionary.ts`. A brand or model that is not there yet is still shown, as written in the spreadsheet (not translated), and the terminal says so: add it to the dictionary for the translation. A trim that is not there is shown in English built from the engine and gearbox. Anything written in the brand and model columns is public, so never put people's names there.

### Car photos

Put a car's photos in `inventory/photos/<Stock ID>/`, for example `inventory/photos/A0100/`, then press `Cmd+Shift+B`. The folder name must be exactly the stock ID; the import creates a folder for every car.

- JPG, PNG and iPhone HEIC all work. Photos are resized for the web and their location (GPS) data is removed.
- They show in name order (`01.jpg`, `02.jpg`…); a photo named `cover.jpg` is shown first.
- Deleting or replacing a photo updates the website the same way. Each website copy is named after its content, so visitors never see an old photo.
- A car without photos shows "Photography coming soon". To show another car's photos of the same model meanwhile, put a `same-as.txt` file containing that car's stock ID in the folder: they are labelled "Representative image" until the car's own photos are added.
- Not automatic, so check before adding: leave out the photo of the nameplate with the VIN (车辆识别代号), people, and screenshots or images with text on them. Plates are not blurred.
- When a car with a temporary ID (`N…`) gets a real stock ID, rename its photo folder to the new ID.

Original photo exports (zips) are kept outside the project, in `Documents/GSAUTO 原始照片`.

### Behind the scenes

`npm run cars:import` (run by `Cmd+Shift+B`) is `scripts/import-cars.ts`. It writes `src/data/stock/cars.generated.ts` and the website photos in `public/images/stock/`. Both are generated: never edit them by hand.

## Stores (car dealers at the base)

The Stores page (`/stores`) lists the dealers selling at the base, each with its own page and cars.

- **Which store sells a car:** the stock list's **门店 (Store)** column. Every car whose 门店 matches a store's `stockListName` appears on that store's page, and its car page shows the store.
- **Adding a real store:** add it to `src/data/stores.ts` (names, description, city, the year it started if known, and the exact 门店 text), optionally a logo in `public/images/stores/`, then write that 门店 text in the store's rows of the Excel file and press `Cmd+Shift+B`.
- **Example stores** ("Example Store 1–4") show groups of cars by brand to preview the design. Like all sample content they appear only on this computer (`SHOW_SAMPLE_DATA=true`), never on the live site. Delete them from `src/data/stores.ts` once real stores are listed.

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

**To put your changes online:** `Terminal > Run Task… > Website: publish to the server` in VS Code. It reads the stock list and photos, copies the website to the server, builds it and restarts it (about 2 minutes). The stock list, original photos and `.env` files never leave this computer.

- Connecting uses the key `~/.ssh/gsauto_server` on this Mac (its public half is on the server). Another computer needs its own key added to the server.
- The server's settings (site address, email sending, `SITE_INDEXABLE`) are in `/etc/gsauto/env` on the server, not in the project.
- A VPN on this computer must let `43.161.206.169` connect directly (V2Box: Route Settings, a rule with that address in the **IP** field, outbound **direct**).
- Going live on auto.gs.cn: the domain's DNS record (at Xinnet) points `auto` to the server's IP, then a free HTTPS certificate is added with certbot and `SITE_INDEXABLE=true` is set on the server.
