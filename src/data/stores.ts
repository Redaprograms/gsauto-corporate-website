/**
 * Stores (car dealers) selling at the GSAUTO base. Each car in the stock list
 * belongs to the store written in its 门店 column: a store here lists the cars
 * whose 门店 is its `stockListName`.
 *
 * To add a real store: add an entry with its names, a short description and
 * the exact 门店 text used in the stock list, then write that text in the 门店
 * column of its cars. Texts missing in a language are shown in English.
 *
 * The EXAMPLE stores are placeholders to preview the design: they show the
 * cars of a few brands, and only on preview copies of the site (like the
 * other sample data, never on the live site). Delete them once real stores
 * are listed.
 */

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
  /** Logo in public/, e.g. "/images/stores/my-store.png" (square; shown in a circle). Without one, the store's initials are shown. */
  logo?: string;
  /** Wide banner photo at the top of the store page. Without one, a photo of one of its cars is used. */
  cover?: string;
  /** Photos of the store (showroom, yard, team), shown in its "About" section. */
  photos?: string[];
  /** The text in the stock list's 门店 column for this store's cars. */
  stockListName?: string;
  /** Example store only: shows the cars of these brands (preview copies only). */
  exampleBrands?: string[];
}

const GUANGZHOU: Localized = { en: "Guangzhou", zh: "广州", fr: "Canton", ar: "قوانغتشو", ru: "Гуанчжоу" };

export const STORES: Store[] = [
  {
    slug: "guangsheng-used-car-city",
    name: { en: "Guangsheng Used Car City", zh: "广盛二手车城", ar: "مدينة قوانغشنغ للسيارات المستعملة" },
    description: {
      en: "GSAUTO's own yard at the Guangzhou Automobile Export (Baiyun) Base. Cars sold directly by GSAUTO, with export documents and shipping handled in-house.",
      zh: "广盛位于广州汽车出口（白云）基地的自营车场。车辆由广盛直接销售，出口手续和运输由广盛统一办理。",
      fr: "Le parc de GSAUTO sur la base d’exportation automobile de Guangzhou (Baiyun). Véhicules vendus directement par GSAUTO, documents d’exportation et transport gérés en interne.",
      ar: "ساحة GSAUTO الخاصة في قاعدة قوانغتشو لتصدير السيارات (بايون). سيارات تبيعها GSAUTO مباشرة، مع تولي مستندات التصدير والشحن داخليًا.",
      ru: "Собственная площадка GSAUTO на экспортной автомобильной базе Гуанчжоу (Байюнь). Автомобили продаёт сама GSAUTO, экспортные документы и доставку она оформляет сама.",
    },
    city: GUANGZHOU,
    verified: true,
    logo: "/images/site/logo-mark.png",
    cover: "/images/site/yard-gate-aerial.webp",
    photos: ["/images/site/hq-building.webp", "/images/site/yard-aerial.webp", "/images/site/yard-top-down.webp"],
    stockListName: "广盛二手车城",
  },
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
