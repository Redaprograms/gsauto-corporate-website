import type { MallCategory, MallProduct } from "@/types/commerce";

/**
 * Parts & accessories shown in the Mall.
 *
 * verify: confirm with GSAUTO which categories it actually sells; remove the
 * others from `categories` (they are listed on the Mall page even when they
 * have no products yet).
 */
export const categories: MallCategory[] = ["ev-charging", "tyres-wheels", "maintenance", "body-lighting", "interior", "electronics"];

/** Real products. Leave `price` out for "Price on request". */
export const products: MallProduct[] = [];
