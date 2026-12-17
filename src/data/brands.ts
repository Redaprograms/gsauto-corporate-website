/**
 * Brand names in the languages that write them differently from English.
 *
 * Keyed by the English brand name used in the vehicle data. French and
 * Russian keep the Latin names, as car brands are written in those markets.
 * Chinese uses each brand's own Chinese name (江淮, not the group name
 * 江汽集团). Arabic uses the spellings of Arabic car sites (تويوتا, بي واي دي).
 *
 * A brand missing here still works: Chinese visitors then see the brand as
 * written in the stock list, everyone else the English name.
 */
export const BRAND_NAMES: Record<string, { zh: string; ar: string }> = {
  Avatr: { zh: "阿维塔", ar: "أفاتر" },
  Baojun: { zh: "宝骏", ar: "باوجون" },
  Buick: { zh: "别克", ar: "بيوك" },
  BYD: { zh: "比亚迪", ar: "بي واي دي" },
  Changan: { zh: "长安", ar: "شانجان" },
  Chery: { zh: "奇瑞", ar: "شيري" },
  Chevrolet: { zh: "雪佛兰", ar: "شيفروليه" },
  Deepal: { zh: "深蓝", ar: "ديبال" },
  Foton: { zh: "福田", ar: "فوتون" },
  "GAC Aion": { zh: "埃安", ar: "جي إيه سي أيون" },
  Geely: { zh: "吉利", ar: "جيلي" },
  "Geely Radar": { zh: "吉利雷达", ar: "جيلي رادار" },
  "Great Wall": { zh: "长城", ar: "جريت وول" },
  Hanteng: { zh: "汉腾", ar: "هانتنغ" },
  Haval: { zh: "哈弗", ar: "هافال" },
  Honda: { zh: "本田", ar: "هوندا" },
  Hyundai: { zh: "现代", ar: "هيونداي" },
  JAC: { zh: "江淮", ar: "جاك" },
  Jetour: { zh: "捷途", ar: "جيتور" },
  Jinbei: { zh: "金杯", ar: "جينبي" },
  Joylong: { zh: "九龙", ar: "جوي لونغ" },
  Kia: { zh: "起亚", ar: "كيا" },
  "Land Rover": { zh: "路虎", ar: "لاند روفر" },
  Landwind: { zh: "陆风", ar: "لاندويند" },
  Leapmotor: { zh: "零跑", ar: "ليب موتور" },
  Leopaard: { zh: "猎豹", ar: "ليوبارد" },
  Lexus: { zh: "雷克萨斯", ar: "لكزس" },
  Mazda: { zh: "马自达", ar: "مازدا" },
  Mitsubishi: { zh: "三菱", ar: "ميتسوبيشي" },
  Neta: { zh: "哪吒", ar: "نيتا" },
  Nissan: { zh: "日产", ar: "نيسان" },
  ORA: { zh: "欧拉", ar: "أورا" },
  Ruichi: { zh: "瑞驰", ar: "رويتشي" },
  Toyota: { zh: "丰田", ar: "تويوتا" },
  Volkswagen: { zh: "大众", ar: "فولكس واجن" },
  VORVAN: { zh: "富万", ar: "فورفان" },
  Zotye: { zh: "众泰", ar: "زوتي" },
};

/** The brand's name in `locale`, or undefined when it is written as in English. */
export function localBrandName(brand: string, locale: string): string | undefined {
  const names = BRAND_NAMES[brand];
  return names && (locale === "zh" || locale === "ar") ? names[locale] : undefined;
}
