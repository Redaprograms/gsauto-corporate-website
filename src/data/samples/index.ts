/**
 * PREVIEW-ONLY SAMPLE DATA.
 *
 * Placeholder prices, auction lots and parts so the new pages can be reviewed
 * before GSAUTO supplies real data. Shown only when SHOW_SAMPLE_DATA=true on a
 * non-indexable deployment (see `showSampleData` in src/lib/site.ts), and
 * every item carries a visible "Sample" badge. None of these figures are
 * real offers. Replace them with real records in src/data/vehicles,
 * src/data/auctions and src/data/mall, then delete this file's entries.
 */
import type { AuctionLot, MallProduct } from "@/types/commerce";
import type { VehiclePrice } from "@/types/vehicle";

const today = "2026-11-23";

export const samplePrices: Record<string, VehiclePrice> = {
  "byd-han-ev": { amount: 24800, currency: "USD", basis: "FOB", from: true, updatedAt: today, sample: true },
  "byd-seagull": { amount: 9600, currency: "USD", basis: "FOB", from: true, updatedAt: today, sample: true },
  "toyota-frontlander": { amount: 16900, currency: "USD", basis: "FOB", from: true, updatedAt: today, sample: true },
  "volkswagen-tiguan-l": { amount: 23500, currency: "USD", basis: "FOB", from: true, updatedAt: today, sample: true },
};

const day = 24 * 60 * 60 * 1000;
const at = (days: number) => new Date(Date.UTC(2026, 10, 23, 10) + days * day).toISOString();

export const sampleLots: AuctionLot[] = [
  {
    id: "L-SAMPLE-01",
    title: { en: "BYD Han EV" },
    vehicleSlug: "byd-han-ev",
    condition: "used",
    year: 2023,
    mileageKm: 18000,
    location: { en: "Guangzhou yard" },
    images: [{ src: "/images/vehicles/byd-han-ev/2.jpg", alt: "BYD Han EV" }],
    startingBid: 17500,
    opensAt: at(-2),
    closesAt: at(9),
    sample: true,
  },
  {
    id: "L-SAMPLE-02",
    title: { en: "Toyota Frontlander" },
    vehicleSlug: "toyota-frontlander",
    condition: "new",
    year: 2025,
    location: { en: "Guangzhou yard" },
    images: [{ src: "/images/vehicles/toyota-frontlander/1.jpg", alt: "Toyota Frontlander" }],
    startingBid: 15200,
    opensAt: at(-1),
    closesAt: at(5),
    sample: true,
  },
  {
    id: "L-SAMPLE-03",
    title: { en: "BYD Seagull × 10" },
    vehicleSlug: "byd-seagull",
    condition: "new",
    year: 2025,
    location: { en: "Foshan" },
    images: [{ src: "/images/vehicles/byd-seagull/1.jpg", alt: "BYD Seagull" }],
    startingBid: 88000,
    opensAt: at(0),
    closesAt: at(14),
    notes: { en: "Batch of 10 vehicles, mixed colours." },
    sample: true,
  },
];

export const sampleProducts: MallProduct[] = [
  { sku: "SMP-EVC-07", name: { en: "7 kW wall charger (Type 2)" }, images: [], category: "ev-charging", price: 320, moq: 10, fits: "Type 2 EVs", sample: true },
  { sku: "SMP-EVC-PORT", name: { en: "Portable charger, 16 A" }, images: [], category: "ev-charging", price: 145, moq: 20, fits: "Type 2 / GB/T EVs", sample: true },
  { sku: "SMP-TYR-235", name: { en: "All-season tyre 235/55 R19" }, images: [], category: "tyres-wheels", price: 88, moq: 40, sample: true },
  { sku: "SMP-MNT-BRK", name: { en: "Front brake pad set" }, images: [], category: "maintenance", price: 36, moq: 50, fits: "BYD Han, BYD Seal", sample: true },
  { sku: "SMP-BDY-LED", name: { en: "LED headlamp assembly" }, images: [], category: "body-lighting", price: null, moq: 5, fits: "Volkswagen Tiguan L", sample: true },
  { sku: "SMP-INT-MAT", name: { en: "All-weather floor mat set" }, images: [], category: "interior", price: 42, moq: 30, fits: "Toyota Frontlander", sample: true },
  { sku: "SMP-ELC-CAM", name: { en: "1080p dash camera" }, images: [], category: "electronics", price: 55, moq: 20, sample: true },
  { sku: "SMP-MNT-FLT", name: { en: "Cabin air filter" }, images: [], category: "maintenance", price: 6, moq: 200, fits: "BYD Seagull", sample: true },
];
