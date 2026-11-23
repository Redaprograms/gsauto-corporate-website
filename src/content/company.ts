/**
 * Company facts — single source of truth for contact details and verified
 * figures used across the website, structured data and emails.
 *
 * Every value below was migrated from the company's current website
 * (https://auto.gs.cn, captured 2026-11-21). Items marked `verify` must be
 * confirmed by GSAUTO before launch — see docs/APPROVAL-CHECKLIST.md.
 */

export const company = {
  legalName: "Guangsheng Automobile Supply Chain (Guangzhou) Co., Ltd.",
  /**
   * Chinese registered name. Not published on the legacy website, so it is not
   * guessed here. verify: supply the exact registered name (营业执照) to enable it.
   */
  legalNameZh: null as string | null,
  brand: "GSAUTO",
  shortName: "Guangsheng Auto",

  contact: {
    /**
     * WhatsApp. The legacy site lists +86 133 1889 4057 on the header, footer
     * and Contact page, but +44 7933 166321 on the Company Profile page.
     * verify: which number(s) should be published.
     */
    whatsapp: "+8613318894057",
    whatsappDisplay: "+86 133 1889 4057",
    phone: "+8619066303536",
    phoneDisplay: "+86 190 6630 3536",
    email: "xiangaolong@guangshengqiche.com",
    /**
     * WeChat. Not published on the legacy site. verify: supply the WeChat ID
     * and a QR code image (e.g. /images/contact/wechat-qr.png) to show the
     * WeChat button in the floating contact dock.
     */
    wechatId: null as string | null,
    wechatQr: null as string | null,
    hours: {
      // "9:00-18:00 Monday-Saturday" (China Standard Time, UTC+8)
      opens: "09:00",
      closes: "18:00",
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const,
      timezone: "Asia/Shanghai",
    },
  },

  address: {
    street: "No. 111, Dayuan North Road",
    district: "Baiyun District",
    city: "Guangzhou",
    region: "Guangdong",
    postalCode: "510000", // verify: legacy site shows the generic city code 510000
    country: "China",
    countryCode: "CN",
    /**
     * Native-script address for Chinese-speaking visitors. Machine-transliterated
     * from the English address — verify the exact Chinese street name.
     */
    zh: "中国广东省广州市白云区大源北路111号",
    zhVerified: false,
  },

  /**
   * Company bases, as supplied by GSAUTO (2026-11-23). Names and notes are
   * translated in the "bases" message namespace. Cities abroad are not named
   * where the company gave only the country.
   */
  bases: [
    { key: "guangzhou", region: "china", headquarters: true },
    { key: "foshan", region: "china" },
    { key: "taiyuan", region: "china" },
    { key: "jilin", region: "china" },
    { key: "khorgos", region: "china" },
    { key: "kashgar", region: "china" },
    { key: "dubai", region: "international" },
    { key: "djibouti", region: "international" },
    { key: "ethiopia", region: "international" },
    { key: "hungary", region: "international" },
  ] as const satisfies readonly { key: string; region: "china" | "international"; headquarters?: boolean }[],

  /** Company vision, as displayed at the Guangzhou headquarters. */
  vision: {
    zh: "做中国最优秀的汽车出口服务商",
    en: "To be China’s most outstanding automobile export service provider",
  },

  /**
   * Figures stated by the company on its legacy Company Profile page.
   * Displayed on the site with wording that attributes them to the company.
   * verify: confirm each figure is current before launch.
   */
  figures: {
    monthlyExportVolume: 1000, // "exports more than 1,000 vehicles ... on average every month"
    parkingAreaSqm: 5000, // "5000 square meters of large-scale free parking"
    plateServiceStations: 2, // "2 comfortable license plate service stations"
  },

  website: "https://auto.gs.cn",

  /** Social profiles — none were listed on the legacy site. Add when available. */
  social: {} as Partial<Record<"linkedin" | "facebook" | "youtube" | "instagram" | "tiktok", string>>,
} as const;

export type Company = typeof company;
