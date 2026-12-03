/**
 * Stores (car dealers) selling at the GSAUTO base. Real stores are entered on
 * the admin page (/admin, "门店") and written to stores.generated.ts by the
 * import; each car on the admin page says which store sells it.
 *
 * The EXAMPLE stores are placeholders to preview the design: they show the
 * cars of a few brands, and only on preview copies of the site (like the
 * other sample data, never on the live site).
 */
import { generatedStores } from "./stores.generated.ts";

type Localized = { en: string } & Partial<Record<"zh" | "fr" | "ar" | "ru", string>>;

export interface Store {
  /** Web address: /stores/<slug>. Lowercase letters, numbers and dashes. */
  slug: string;
  name: Localized;
  description: Localized;
  city?: Localized;
  /** Year the store started trading. Leave out when not known. */
  since?: number;
  /** Checked by GSAUTO: shows the "Verified" badge. */
  verified?: boolean;
  /** Logo (square; shown in a circle). Without one, the store's initials are shown. */
  logo?: string;
  /** Wide banner photo at the top of the store page. Without one, a photo of one of its cars is used. */
  cover?: string;
  /** Photos of the store (showroom, yard, team), shown in its "About" section. */
  photos?: string[];
  /** Example store only: shows the cars of these brands (preview copies only). */
  exampleBrands?: string[];
  /** The store's own contacts: its page shows them instead of GSAUTO's. */
  contact?: StoreContactInfo;
}

/** Phone and WhatsApp in international form (+86…), with the number as typed for display. */
export interface StoreContactInfo {
  phone?: string;
  phoneDisplay?: string;
  whatsapp?: string;
  whatsappDisplay?: string;
  email?: string;
  wechatId?: string;
  wechatQr?: string;
}

const GUANGZHOU: Localized = { en: "Guangzhou", zh: "广州", fr: "Canton", ar: "قوانغتشو", ru: "Гуанчжоу" };

export const STORES: Store[] = [
  ...generatedStores,
  ...[
    { n: 1, since: 2015, brands: ["Toyota", "Lexus", "Honda", "Nissan", "Mazda", "Mitsubishi"] },
    { n: 2, since: 2019, brands: ["BYD", "GAC Aion", "Leapmotor", "Neta", "ORA", "Avatr", "Deepal"] },
    { n: 3, since: 2012, brands: ["Jetour", "Chery", "Haval", "Great Wall", "Changan", "Geely", "Geely Radar"] },
    { n: 4, since: 2018, brands: ["Landwind", "Zotye", "Hanteng", "Jinbei", "Joylong", "Foton", "Baojun", "JAC", "Leopaard"] },
  ].map(({ n, since, brands }) => ({
    slug: `example-store-${n}`,
    name: { en: `Example Store ${n}`, zh: `示例车行 ${n}`, fr: `Concessionnaire exemple ${n}`, ar: `معرض تجريبي ${n}`, ru: `Пример автосалона ${n}` },
    description: {
      en: "Example store to preview the page. Replace it with a real store's name, logo and description.",
      zh: "用于预览页面的示例车行，请替换为真实车行的名称、标志和介绍。",
      fr: "Concessionnaire d’exemple pour prévisualiser la page. Remplacez-le par le nom, le logo et la description d’un vrai concessionnaire.",
      ar: "معرض تجريبي لمعاينة الصفحة. استبدله باسم معرض حقيقي وشعاره ووصفه.",
      ru: "Пример автосалона для предпросмотра страницы. Замените его названием, логотипом и описанием настоящего автосалона.",
    },
    city: GUANGZHOU,
    since,
    verified: n !== 4,
    exampleBrands: brands,
  })),
];
