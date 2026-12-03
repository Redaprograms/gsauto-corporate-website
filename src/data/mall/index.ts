import { generatedProducts } from "@/data/content.generated";
import { MALL_CATEGORIES, type MallCategory, type MallProduct } from "@/types/commerce";

/** The Mall's categories, in this order (only those with products are listed, once there are products). */
export const categories: readonly MallCategory[] = MALL_CATEGORIES;

/** Products, entered on the admin page (/admin, "商城"). Without a price: "Price on request". */
export const products: MallProduct[] = generatedProducts;
