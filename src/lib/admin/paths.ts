import path from "node:path";

/**
 * Where the admin page keeps the cars, stores, news, lots, products and photos: GSAUTO_DATA_DIR
 * (/srv/gsauto/data on the server). Not set on a computer used for
 * development: the admin page then says it is not available here.
 */
export const DATA_DIR = process.env.GSAUTO_DATA_DIR ? path.resolve(process.env.GSAUTO_DATA_DIR) : "";
export const adminAvailable = Boolean(DATA_DIR);

export const paths = {
  /** The cars (edited on the admin page). */
  cars: path.join(DATA_DIR, "cars.json"),
  /** The stores (edited on the admin page). */
  stores: path.join(DATA_DIR, "stores.json"),
  /** A copy of cars.json / stores.json before each change. */
  history: path.join(DATA_DIR, "history"),
  /** Stock lists uploaded from Excel (kept as received). */
  stockUploads: path.join(DATA_DIR, "stock"),
  photos: path.join(DATA_DIR, "photos"),
  storePhotos: path.join(DATA_DIR, "store-photos"),
  /** News, auction lots and mall products (edited on the admin page). */
  news: path.join(DATA_DIR, "news.json"),
  lots: path.join(DATA_DIR, "lots.json"),
  products: path.join(DATA_DIR, "products.json"),
  /** The company's contacts and figures, and its WeChat QR code (admin page). */
  company: path.join(DATA_DIR, "company.json"),
  companyPhotos: path.join(DATA_DIR, "company-photos"),
  /** Every inquiry and bid sent from the website, one file each. */
  inquiries: path.join(DATA_DIR, "inquiries"),
  /** The shipments buyers can follow on the tracking page (admin page). */
  shipments: path.join(DATA_DIR, "shipments.json"),
  /** Photos of deleted cars and stores (moved here, not erased). */
  trash: path.join(DATA_DIR, "trash"),
  password: path.join(DATA_DIR, "admin-password"),
  status: path.join(DATA_DIR, "status.json"),
  report: path.join(DATA_DIR, "import-report.json"),
  log: path.join(DATA_DIR, "build.log"),
  request: path.join(DATA_DIR, "rebuild-request"),
};

export { STOCK_ID, STORE_SLUG } from "@/lib/stock/records";
