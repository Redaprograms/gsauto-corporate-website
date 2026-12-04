/**
 * Company facts — single source of truth for contact details and verified
 * figures used across the website, structured data and emails.
 *
 * Every value below was migrated from the company's current website
 * (https://auto.gs.cn, captured 2026-11-21). Items marked `verify` must be
 * confirmed by GSAUTO before launch — see docs/APPROVAL-CHECKLIST.md.
 *
 * The contacts (WhatsApp, phone, email, WeChat ID and QR code) and the figures
 * can be changed on the admin page (公司信息 · Company): those values, in
 * src/data/company.generated.ts, replace the ones written here.
 */
import { generatedCompany as edited } from "@/data/company.generated";

/** The values written here, before the admin page's changes. */
export const companyDefaults = {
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
    email: "xiangaolong@guangshengqiche.cn",
    /**
     * Company WeChat (广盛汽车供应链), supplied by GSAUTO. Visitors scan the QR
     * code or search the ID (the phone number) in WeChat to add the account.
     */
    wechatId: "+86 190 6630 3536" as string | null,
    wechatQr: "/images/contact/wechat-qr.png" as string | null,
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
    /**
     * The exact spot for the "Open in maps" links, taken from the company's
     * place on Apple Maps (supplied by GSAUTO, 2026-12-02). Coordinates are in
     * the GCJ-02 system used by Chinese maps (Amap, Apple and Google in China);
     * Baidu is told so, so its pin lands on the same spot.
     */
    map: {
      lat: 23.280032,
      lng: 113.356854,
      name: "GSAUTO 广盛汽车供应链",
      /** The company's name on Amap (2026-12-02): Amap opens its place page; Baidu, where it is not listed, labels the pin with it. */
      chineseMapsName: "广盛汽车供应链(广州)有限公司",
      appleUrl:
        "https://maps.apple.com/place?address=Dayuan%20North%20Road%20and%20Milong%20Shangnan%20Street%20Intersection%20North%20140%20Meters,%20Baiyun,%20Guangzhou,%20Guangdong%20China&coordinate=23.280032,113.356854&name=Guangsheng%20Automobile%20Gongyinglian%20(Guangzhou)%20Co.,%20Ltd.&place-id=H2710I3F99A205052E8",
    },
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

export const company = {
  ...companyDefaults,
  contact: { ...companyDefaults.contact, ...edited.contact },
  figures: { ...companyDefaults.figures, ...edited.figures },
};

export type Company = typeof company;
