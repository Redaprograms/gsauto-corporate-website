/**
 * New-energy commercial vehicles: electric vans and light trucks.
 *
 * Specifications and China guide prices (指导价) from Autohome (汽车之家),
 * captured 2026-12-17; the Ruichi C3 refrigerated version from Ruichi's own
 * website. Photos supplied by Autohome for use on this website.
 *
 * Guide prices are the manufacturer's prices for the Chinese market, shown as
 * "New price in China". They are not export prices: those stay "Price on
 * request" until the sales team confirms them.
 */
import type { BodyType, Vehicle } from "@/types/vehicle";
import { BRAND_NAMES } from "../brands.ts";

type Locale = "zh" | "fr" | "ar" | "ru";
type Text = { en: string } & Record<Locale, string>;

const RETRIEVED = "2026-12-17";
const LOCALES: Locale[] = ["zh", "fr", "ar", "ru"];

/** Added to descriptions where the photo shows another version of the same model. */
const PHOTO_PASSENGER: Text = {
  en: "The photo shows the passenger version with windows; the cargo van has closed side panels.",
  zh: "图片为客运版外观，货运版为盲窗车身。",
  fr: "La photo montre la version passagers vitrée ; le fourgon a des flancs tôlés.",
  ar: "تُظهر الصورة نسخة الركاب ذات النوافذ؛ أما فان البضائع فجوانبه مغلقة.",
  ru: "На фото пассажирская версия с окнами; у грузового фургона глухие боковины.",
};
const PHOTO_FLATBED: Text = {
  en: "The photo shows the flatbed version.",
  zh: "图片为栏板版外观。",
  fr: "La photo montre la version plateau.",
  ar: "تُظهر الصورة نسخة الصندوق المفتوح.",
  ru: "На фото бортовая версия.",
};

interface Entry {
  slug: string;
  reference: string;
  brand: string;
  model: string;
  variant: string;
  /** Model and version as written in each language. */
  name: Record<Locale, string>;
  bodyType: Extract<BodyType, "ev-van" | "truck">;
  seats: number;
  modelYear: number;
  launchDate?: string;
  /** Version as Autohome names it, in English. */
  version: string;
  description: Text;
  photoNote?: Text;
  rangeKm: number;
  batteryKwh: number;
  catl?: boolean;
  powerKw: number;
  torqueNm: number;
  topSpeedKmh?: number;
  dimensions: string;
  wheelbaseMm: number;
  cargoBox?: string;
  cargoVolume?: string;
  charging?: { minutes: number; window?: "20–80%" | "30–80%" };
  /** Guide price of this version and of all versions of the series, in CNY. */
  msrp: number;
  msrpRange: readonly [number, number];
  photos: string[];
  sourceUrl: string;
}

const yuan = (n: number) => `¥${n.toLocaleString("en-US")}`;

function build(e: Entry): Vehicle {
  const body = e.bodyType === "truck" ? "Light truck" : "EV van";
  const describe = (l: keyof Text) => [e.description[l], e.photoNote?.[l]].filter(Boolean).join(" ");
  const chargingLabel = e.charging?.window ? `Fast charging (${e.charging.window})` : "Fast charging";
  return {
    slug: e.slug,
    reference: e.reference,
    brand: e.brand,
    model: e.model,
    variant: e.variant,
    bodyType: e.bodyType,
    powertrain: "bev",
    powertrainBasis: "stated",
    modelYear: e.modelYear,
    launchDate: e.launchDate ?? null,
    seats: e.seats,
    description: describe("en"),
    translations: Object.fromEntries(LOCALES.map((l) => [l, {
      ...(l === "zh" || l === "ar" ? { brand: BRAND_NAMES[e.brand]?.[l] } : {}),
      model: e.name[l],
      description: describe(l),
    }])),
    keySpecs: [
      { key: "range", value: `${e.rangeKm} km` },
      { key: "battery", value: `${e.batteryKwh} kWh` },
      { key: "seats", value: String(e.seats) },
    ],
    specGroups: [
      { title: "Vehicle information", items: [
        { label: "Brand", value: e.brand },
        { label: "Model", value: `${e.model} ${e.variant}` },
        { label: "Version", value: e.version },
        { label: "Model year", value: String(e.modelYear) },
        { label: "Body type", value: body },
        { label: "Powertrain", value: "Battery electric" },
        { label: "Seats", value: String(e.seats) },
      ]},
      { title: "Battery and charging", items: [
        { label: "Range (CLTC)", value: `${e.rangeKm} km` },
        { label: "Battery capacity", value: `${e.batteryKwh} kWh` },
        { label: "Battery type", value: e.catl ? "Lithium iron phosphate (LFP), CATL" : "Lithium iron phosphate (LFP)" },
        ...(e.charging ? [{ label: chargingLabel, value: `${e.charging.minutes} min` }] : []),
      ]},
      { title: "Motor and performance", items: [
        { label: "Max power", value: `${e.powerKw} kW` },
        { label: "Max torque", value: `${e.torqueNm} N·m` },
        ...(e.topSpeedKmh ? [{ label: "Top speed", value: `${e.topSpeedKmh} km/h` }] : []),
      ]},
      { title: "Dimensions", items: [
        { label: "Length × width × height", value: `${e.dimensions} mm` },
        { label: "Wheelbase", value: `${e.wheelbaseMm} mm` },
        ...(e.cargoBox ? [{ label: "Cargo box (L × W × H)", value: `${e.cargoBox} mm` }] : []),
        ...(e.cargoVolume ? [{ label: "Cargo volume", value: e.cargoVolume }] : []),
      ]},
      { title: "Price in China", items: [
        { label: "Guide price of this version", value: yuan(e.msrp) },
        { label: "Guide price range", value: `${yuan(e.msrpRange[0])} – ${yuan(e.msrpRange[1])}` },
      ]},
    ],
    images: e.photos.map((src, i) => ({
      src: `/images/vehicles/${src}`,
      alt: `${e.brand} ${e.model} ${e.variant}${i ? " front view" : ""}`,
      width: 480,
      height: 360,
      kind: "representative",
      credit: { author: "Autohome (汽车之家)", license: "Used with permission", sourceUrl: e.sourceUrl },
    })),
    availability: "on-request",
    msrpCny: e.msrp,
    source: { origin: "company", url: e.sourceUrl, retrievedAt: RETRIEVED, legacyName: `${e.brand} ${e.model} ${e.variant}` },
  };
}

const EC75 = "https://car.autohome.com.cn/config/series/7362.html";
const R5 = "https://car.autohome.com.cn/config/series/8136.html";
const C3 = "https://car.autohome.com.cn/config/series/8282.html";

const EC75_PASSENGER = {
  brand: "Ruichi", model: "EC75", bodyType: "ev-van", modelYear: 2026,
  rangeKm: 403, batteryKwh: 58.24, powerKw: 100, torqueNm: 240, topSpeedKmh: 90,
  dimensions: "5130 × 1860 × 2020", wheelbaseMm: 3200, charging: { minutes: 18, window: "20–80%" },
  msrpRange: [82900, 142900], sourceUrl: EC75,
} as const;

const C3_COMMON = {
  brand: "Ruichi", model: "C3", bodyType: "truck", seats: 2, modelYear: 2025,
  rangeKm: 327, batteryKwh: 52.16, powerKw: 70, torqueNm: 230, topSpeedKmh: 90,
  wheelbaseMm: 3360, charging: { minutes: 18, window: "20–80%" }, sourceUrl: C3,
} as const;

const entries: Entry[] = [
  {
    slug: "ruichi-ec75-cargo", reference: "GS-RC-EC75-C",
    brand: "Ruichi", model: "EC75", variant: "Cargo Van",
    name: { zh: "EC75 货运版", fr: "EC75 Fourgon", ar: "EC75 فان بضائع", ru: "EC75 фургон" },
    bodyType: "ev-van", seats: 2, modelYear: 2026, version: "2026 Cargo, Super-charge Pioneer I",
    description: {
      en: "An electric panel van with a 3 m cargo box and 401 km CLTC range, built for city and regional deliveries. Fast charging from 20% to 80% takes about 18 minutes.",
      zh: "纯电动封闭厢式货车，货箱长约3米，CLTC续航401公里，适合城市及城际配送。20%–80%快充约18分钟。",
      fr: "Fourgon tôlé électrique avec un espace de chargement de 3 m et 401 km d’autonomie CLTC, conçu pour les livraisons urbaines et régionales. La recharge rapide de 20 à 80 % prend environ 18 minutes.",
      ar: "فان بضائع كهربائي مغلق بصندوق شحن بطول 3 أمتار ومدى 401 كم وفق معيار CLTC، مصمم للتوصيل داخل المدن وبين المناطق. يستغرق الشحن السريع من 20% إلى 80% نحو 18 دقيقة.",
      ru: "Электрический цельнометаллический фургон с грузовым отсеком длиной 3 м и запасом хода 401 км по CLTC для городской и региональной доставки. Быстрая зарядка с 20 до 80 % занимает около 18 минут.",
    },
    photoNote: PHOTO_PASSENGER,
    rangeKm: 401, batteryKwh: 58.24, powerKw: 70, torqueNm: 230, topSpeedKmh: 90,
    dimensions: "5130 × 1860 × 2020", wheelbaseMm: 3200, cargoBox: "3025 × 1750 × 1455",
    charging: { minutes: 18, window: "20–80%" },
    msrp: 93900, msrpRange: [90900, 138900],
    photos: ["ruichi-ec75-cargo/1.jpg", "ruichi-ec75-cargo/2.jpg"], sourceUrl: EC75,
  },
  {
    ...EC75_PASSENGER,
    slug: "ruichi-ec75-6-seater", reference: "GS-RC-EC75-P6",
    variant: "Passenger, 6 seats",
    name: { zh: "EC75 客运版 6座", fr: "EC75 Minibus 6 places", ar: "EC75 ركاب 6 مقاعد", ru: "EC75 пассажирский, 6 мест" },
    seats: 6, version: "2026 Passenger, Smart Super-charge Pioneer I, 6 seats",
    description: {
      en: "A six-seat electric passenger van with a 403 km CLTC range and a 100 kW motor, suited to shuttles, staff transport and business use. Also offered with 9 seats; 11- and 14-seat versions can be checked on request.",
      zh: "6座纯电动客运车，CLTC续航403公里，电机功率100千瓦，适合班车、员工通勤及商务用车。另有9座版本，11座/14座版本可咨询。",
      fr: "Minibus électrique 6 places avec 403 km d’autonomie CLTC et un moteur de 100 kW, adapté aux navettes, au transport de personnel et à un usage professionnel. Existe aussi en 9 places ; versions 11 et 14 places sur demande.",
      ar: "فان ركاب كهربائي بستة مقاعد ومدى 403 كم وفق CLTC ومحرك بقدرة 100 كيلوواط، مناسب لنقل الموظفين والرحلات المكوكية والاستخدام التجاري. يتوفر أيضًا بتسعة مقاعد، ويمكن الاستفسار عن نسختي 11 و14 مقعدًا.",
      ru: "Шестиместный электрический пассажирский фургон с запасом хода 403 км по CLTC и мотором 100 кВт для шаттлов, перевозки персонала и коммерческого использования. Есть 9-местная версия; версии на 11 и 14 мест — по запросу.",
    },
    msrp: 100900,
    photos: ["ruichi-ec75-6-seater/1.jpg", "ruichi-ec75-6-seater/2.jpg"],
  },
  {
    ...EC75_PASSENGER,
    slug: "ruichi-ec75-9-seater", reference: "GS-RC-EC75-P9",
    variant: "Passenger, 9 seats",
    name: { zh: "EC75 客运版 9座", fr: "EC75 Minibus 9 places", ar: "EC75 ركاب 9 مقاعد", ru: "EC75 пассажирский, 9 мест" },
    seats: 9, version: "2026 Passenger, Smart Super-charge Pioneer I, 9 seats",
    description: {
      en: "The nine-seat version of the EC75 electric passenger van, with 403 km CLTC range and fast charging from 20% to 80% in about 18 minutes. 11- and 14-seat versions can be checked on request.",
      zh: "EC75纯电动客运车9座版，CLTC续航403公里，20%–80%快充约18分钟。11座/14座版本可咨询。",
      fr: "Version 9 places du minibus électrique EC75, avec 403 km d’autonomie CLTC et une recharge rapide de 20 à 80 % en 18 minutes environ. Versions 11 et 14 places sur demande.",
      ar: "نسخة بتسعة مقاعد من فان الركاب الكهربائي EC75، بمدى 403 كم وفق CLTC وشحن سريع من 20% إلى 80% في نحو 18 دقيقة. يمكن الاستفسار عن نسختي 11 و14 مقعدًا.",
      ru: "Девятиместная версия электрического пассажирского фургона EC75 с запасом хода 403 км по CLTC и быстрой зарядкой с 20 до 80 % примерно за 18 минут. Версии на 11 и 14 мест — по запросу.",
    },
    msrp: 101900,
    photos: ["ruichi-ec75-9-seater/1.jpg", "ruichi-ec75-9-seater/2.jpg"],
  },
  {
    slug: "ruichi-r5-cargo", reference: "GS-RC-R5-C",
    brand: "Ruichi", model: "R5", variant: "Cargo Van, Beyond",
    name: { zh: "R5 货运 超越版", fr: "R5 Fourgon, finition Beyond", ar: "R5 فان بضائع، فئة Beyond", ru: "R5 фургон, версия Beyond" },
    bodyType: "ev-van", seats: 2, modelYear: 2025, version: "2025 Cargo, Smart Super-charge Beyond I",
    description: {
      en: "An electric panel van in the higher Beyond trim, with a 3 m cargo box, 322 km CLTC range and fast charging from 20% to 80% in about 18 minutes.",
      zh: "超越版纯电动封闭厢式货车，货箱长约3米，CLTC续航322公里，20%–80%快充约18分钟。",
      fr: "Fourgon tôlé électrique en finition supérieure Beyond, avec un espace de chargement de 3 m, 322 km d’autonomie CLTC et une recharge rapide de 20 à 80 % en 18 minutes environ.",
      ar: "فان بضائع كهربائي مغلق بالفئة الأعلى Beyond، بصندوق شحن بطول 3 أمتار ومدى 322 كم وفق CLTC وشحن سريع من 20% إلى 80% في نحو 18 دقيقة.",
      ru: "Электрический цельнометаллический фургон в старшей версии Beyond с грузовым отсеком 3 м, запасом хода 322 км по CLTC и быстрой зарядкой с 20 до 80 % примерно за 18 минут.",
    },
    photoNote: PHOTO_PASSENGER,
    rangeKm: 322, batteryKwh: 52.16, powerKw: 70, torqueNm: 230, topSpeedKmh: 90,
    dimensions: "5170 × 1860 × 2020", wheelbaseMm: 3200, cargoBox: "3025 × 1750 × 1455",
    charging: { minutes: 18, window: "20–80%" },
    msrp: 100900, msrpRange: [78900, 139900],
    photos: ["ruichi-r5-cargo/1.jpg"], sourceUrl: R5,
  },
  {
    slug: "ruichi-r5-passenger", reference: "GS-RC-R5-P",
    brand: "Ruichi", model: "R5", variant: "Passenger, Beyond",
    name: { zh: "R5 客运 超越版", fr: "R5 Minibus, finition Beyond", ar: "R5 ركاب، فئة Beyond", ru: "R5 пассажирский, версия Beyond" },
    bodyType: "ev-van", seats: 6, modelYear: 2025, version: "2025 Passenger, Smart Super-charge Beyond I",
    description: {
      en: "A six-seat electric passenger van in the Beyond trim, with 338 km CLTC range and a top speed of 100 km/h.",
      zh: "超越版6座纯电动客运车，CLTC续航338公里，最高车速100公里/小时。",
      fr: "Minibus électrique 6 places en finition Beyond, avec 338 km d’autonomie CLTC et une vitesse maximale de 100 km/h.",
      ar: "فان ركاب كهربائي بستة مقاعد بفئة Beyond، بمدى 338 كم وفق CLTC وسرعة قصوى 100 كم/س.",
      ru: "Шестиместный электрический пассажирский фургон в версии Beyond с запасом хода 338 км по CLTC и максимальной скоростью 100 км/ч.",
    },
    rangeKm: 338, batteryKwh: 52.16, powerKw: 70, torqueNm: 230, topSpeedKmh: 100,
    dimensions: "5170 × 1860 × 2020", wheelbaseMm: 3200,
    charging: { minutes: 18, window: "20–80%" },
    msrp: 102900, msrpRange: [80900, 143900],
    photos: ["ruichi-r5-passenger/1.jpg"], sourceUrl: R5,
  },
  {
    slug: "ruichi-c9", reference: "GS-RC-C9",
    brand: "Ruichi", model: "C9", variant: "Pioneer Box Truck",
    name: { zh: "C9 先锋版 厢式", fr: "C9 Pioneer, caisse fourgon", ar: "C9 Pioneer، صندوق مغلق", ru: "C9 Pioneer, фургон" },
    bodyType: "truck", seats: 3, modelYear: 2026, version: "2026 Pioneer II, box body with double rear doors, CATL battery",
    description: {
      en: "An electric light truck with a 4.3 m box body, a 120 kWh CATL battery and 403 km CLTC range. 2C fast charging takes it from 20% to 80% in about 18 minutes. Also available with a 99.9 kWh battery and other body types.",
      zh: "纯电动轻卡，厢体长约4.3米，搭载宁德时代120.18千瓦时电池，CLTC续航403公里。2C超充，20%–80%约18分钟。另有99.9千瓦时版本及仓栅等多种货箱。",
      fr: "Camion léger électrique à caisse fourgon de 4,3 m, batterie CATL de 120 kWh et 403 km d’autonomie CLTC. La recharge rapide 2C passe de 20 à 80 % en 18 minutes environ. Existe aussi avec une batterie de 99,9 kWh et d’autres carrosseries.",
      ar: "شاحنة خفيفة كهربائية بصندوق مغلق بطول 4.3 متر وبطارية CATL بسعة 120 كيلوواط ساعة ومدى 403 كم وفق CLTC. يشحن الشحن السريع 2C البطارية من 20% إلى 80% في نحو 18 دقيقة. تتوفر أيضًا ببطارية 99.9 كيلوواط ساعة وبأنواع صناديق أخرى.",
      ru: "Электрический лёгкий грузовик с фургоном длиной 4,3 м, батареей CATL на 120 кВт·ч и запасом хода 403 км по CLTC. Быстрая зарядка 2C с 20 до 80 % занимает около 18 минут. Доступны версия с батареей 99,9 кВт·ч и другие типы кузова.",
    },
    rangeKm: 403, batteryKwh: 120.18, catl: true, powerKw: 140, torqueNm: 420, topSpeedKmh: 100,
    dimensions: "5995 × 2170 × 3180", wheelbaseMm: 3360, cargoBox: "4315 × 2100 × 2210",
    charging: { minutes: 18, window: "20–80%" },
    msrp: 229900, msrpRange: [209900, 229900],
    photos: ["ruichi-c9/1.jpg"], sourceUrl: "https://car.autohome.com.cn/config/series/8668.html",
  },
  {
    slug: "ruichi-c5l", reference: "GS-RC-C5L",
    brand: "Ruichi", model: "C5L", variant: "Super-charge Pioneer, Flatbed",
    name: { zh: "C5L 超充先锋版 栏板", fr: "C5L Super-charge Pioneer, plateau", ar: "C5L Super-charge Pioneer، صندوق مفتوح", ru: "C5L Super-charge Pioneer, бортовой" },
    bodyType: "truck", seats: 2, modelYear: 2026, version: "2026 Single-cab flatbed, Pioneer",
    description: {
      en: "An electric light truck with a 3.8 m flatbed, a 70.92 kWh battery and 415 km CLTC range. Fast charging from 20% to 80% takes about 25 minutes. Stake and box bodies are also available.",
      zh: "纯电动轻卡，栏板货箱长约3.8米，70.92千瓦时电池，CLTC续航415公里。20%–80%快充约25分钟。另有仓栅、厢式货箱可选。",
      fr: "Camion léger électrique à plateau de 3,8 m, batterie de 70,92 kWh et 415 km d’autonomie CLTC. La recharge rapide de 20 à 80 % prend environ 25 minutes. Existe aussi en version ridelles hautes et fourgon.",
      ar: "شاحنة خفيفة كهربائية بصندوق مفتوح بطول 3.8 متر وبطارية 70.92 كيلوواط ساعة ومدى 415 كم وفق CLTC. يستغرق الشحن السريع من 20% إلى 80% نحو 25 دقيقة. تتوفر أيضًا بصندوق شبكي أو مغلق.",
      ru: "Электрический лёгкий грузовик с бортовой платформой 3,8 м, батареей 70,92 кВт·ч и запасом хода 415 км по CLTC. Быстрая зарядка с 20 до 80 % — около 25 минут. Есть версии с решётчатым кузовом и фургоном.",
    },
    rangeKm: 415, batteryKwh: 70.92, powerKw: 110, torqueNm: 260, topSpeedKmh: 80,
    dimensions: "5995 × 1920 × 2035", wheelbaseMm: 3700, cargoBox: "3798 × 1820 × 380",
    charging: { minutes: 25, window: "20–80%" },
    msrp: 168800, msrpRange: [168800, 173800],
    photos: ["ruichi-c5l/1.jpg"], sourceUrl: "https://car.autohome.com.cn/config/series/8749.html",
  },
  {
    ...C3_COMMON,
    slug: "ruichi-c3-flatbed", reference: "GS-RC-C3-FB",
    variant: "Flatbed",
    name: { zh: "C3 栏板", fr: "C3 Plateau", ar: "C3 صندوق مفتوح", ru: "C3 бортовой" },
    version: "2025 Pioneer flatbed, single cab",
    description: {
      en: "A compact electric mini truck with a 3.3 m flatbed, a 52.16 kWh battery and 327 km CLTC range, easy to drive in narrow city streets.",
      zh: "紧凑型纯电动微卡，栏板货箱长3.3米，52.16千瓦时电池，CLTC续航327公里，适合城市窄路通行。",
      fr: "Mini-camion électrique compact à plateau de 3,3 m, batterie de 52,16 kWh et 327 km d’autonomie CLTC, facile à conduire dans les rues étroites.",
      ar: "شاحنة صغيرة كهربائية مدمجة بصندوق مفتوح بطول 3.3 متر وبطارية 52.16 كيلوواط ساعة ومدى 327 كم وفق CLTC، سهلة القيادة في شوارع المدن الضيقة.",
      ru: "Компактный электрический мини-грузовик с бортовой платформой 3,3 м, батареей 52,16 кВт·ч и запасом хода 327 км по CLTC, удобный на узких городских улицах.",
    },
    dimensions: "5330 × 1785 × 2010", cargoBox: "3300 × 1680 × 380",
    msrp: 119900, msrpRange: [79900, 127900],
    photos: ["ruichi-c3-flatbed/1.jpg"],
  },
  {
    ...C3_COMMON,
    slug: "ruichi-c3-stake", reference: "GS-RC-C3-ST",
    variant: "Stake Body",
    name: { zh: "C3 仓栅", fr: "C3 Ridelles hautes", ar: "C3 صندوق شبكي", ru: "C3 с решётчатым кузовом" },
    version: "2025 Pioneer stake body, single cab",
    description: {
      en: "The C3 electric mini truck with a stake (fence) body for bulky or tall loads, 327 km CLTC range and fast charging from 20% to 80% in about 18 minutes.",
      zh: "瑞驰C3纯电动微卡仓栅版，适合运输体积较大或较高的货物，CLTC续航327公里，20%–80%快充约18分钟。",
      fr: "Le mini-camion électrique C3 à ridelles hautes pour les charges volumineuses, avec 327 km d’autonomie CLTC et une recharge rapide de 20 à 80 % en 18 minutes environ.",
      ar: "الشاحنة الصغيرة الكهربائية C3 بصندوق شبكي للحمولات الكبيرة أو المرتفعة، بمدى 327 كم وفق CLTC وشحن سريع من 20% إلى 80% في نحو 18 دقيقة.",
      ru: "Электрический мини-грузовик C3 с решётчатым кузовом для объёмных и высоких грузов, запасом хода 327 км по CLTC и быстрой зарядкой с 20 до 80 % примерно за 18 минут.",
    },
    photoNote: PHOTO_FLATBED,
    dimensions: "5330 × 1785 × 2455",
    msrp: 122900, msrpRange: [82900, 130900],
    photos: ["ruichi-c3-stake/1.jpg"],
  },
  {
    ...C3_COMMON,
    slug: "ruichi-c3-box", reference: "GS-RC-C3-BX",
    variant: "Box Truck",
    name: { zh: "C3 厢式", fr: "C3 Fourgon", ar: "C3 صندوق مغلق", ru: "C3 фургон" },
    version: "2025 Pioneer box body, single cab",
    description: {
      en: "The C3 electric mini truck with a closed 3.1 m box that keeps goods dry and secure, 327 km CLTC range and fast charging from 20% to 80% in about 18 minutes.",
      zh: "瑞驰C3纯电动微卡厢式版，封闭厢体长约3.1米，货物防雨防盗，CLTC续航327公里，20%–80%快充约18分钟。",
      fr: "Le mini-camion électrique C3 avec une caisse fermée de 3,1 m qui protège les marchandises, 327 km d’autonomie CLTC et une recharge rapide de 20 à 80 % en 18 minutes environ.",
      ar: "الشاحنة الصغيرة الكهربائية C3 بصندوق مغلق بطول 3.1 متر يحمي البضائع، بمدى 327 كم وفق CLTC وشحن سريع من 20% إلى 80% في نحو 18 دقيقة.",
      ru: "Электрический мини-грузовик C3 с закрытым фургоном длиной 3,1 м, защищающим груз, запасом хода 327 км по CLTC и быстрой зарядкой с 20 до 80 % примерно за 18 минут.",
    },
    photoNote: PHOTO_FLATBED,
    dimensions: "5330 × 1790 × 2600", cargoBox: "3130 × 1725 × 1700",
    msrp: 123900, msrpRange: [83900, 131900],
    photos: ["ruichi-c3-box/1.jpg"],
  },
  {
    ...C3_COMMON,
    slug: "ruichi-c3-refrigerated", reference: "GS-RC-C3-RF",
    variant: "Refrigerated",
    name: { zh: "C3 冷藏", fr: "C3 Frigorifique", ar: "C3 مبردة", ru: "C3 рефрижератор" },
    version: "Smart Pioneer, refrigerated body",
    description: {
      en: "The C3 electric mini truck with an insulated refrigerated box for food and cold-chain deliveries, with 320 km CLTC range.",
      zh: "瑞驰C3纯电动微卡冷藏版，配保温冷藏厢，适合食品及冷链配送，CLTC续航320公里。",
      fr: "Le mini-camion électrique C3 avec une caisse frigorifique isolée pour les livraisons alimentaires et la chaîne du froid, avec 320 km d’autonomie CLTC.",
      ar: "الشاحنة الصغيرة الكهربائية C3 بصندوق تبريد معزول لتوصيل الأغذية وسلسلة التبريد، بمدى 320 كم وفق CLTC.",
      ru: "Электрический мини-грузовик C3 с изотермическим рефрижераторным кузовом для доставки продуктов и холодовой логистики, запас хода 320 км по CLTC.",
    },
    photoNote: PHOTO_FLATBED,
    rangeKm: 320, dimensions: "5330 × 1790 × 2600", cargoBox: "3030 × 1625 × 1560",
    msrp: 166900, msrpRange: [166900, 171900],
    photos: ["ruichi-c3-refrigerated/1.jpg"],
  },
  {
    slug: "vorvan-v8", reference: "GS-VV-V8",
    brand: "VORVAN", model: "V8", variant: "Long Range",
    name: { zh: "V8 长续航版", fr: "V8 Grande autonomie", ar: "V8 مدى طويل", ru: "V8, увеличенный запас хода" },
    bodyType: "ev-van", seats: 2, modelYear: 2027, launchDate: "November 2026", version: "2027 V8 Long Range",
    description: {
      en: "An electric panel van from Guangxi Sunlong, launched in November 2026, with an 8 m³ cargo area, 270° rear doors, a low 606 mm loading height and 350 km CLTC range on a CATL battery.",
      zh: "广西申龙出品的纯电动封闭货车，2026年11月上市，货厢容积8立方米，尾门270°对开，货台高度仅606毫米，搭载宁德时代电池，CLTC续航350公里。",
      fr: "Fourgon électrique de Guangxi Sunlong lancé en novembre 2026, avec 8 m³ de chargement, des portes arrière ouvrant à 270°, un seuil de chargement bas de 606 mm et 350 km d’autonomie CLTC grâce à une batterie CATL.",
      ar: "فان بضائع كهربائي من Guangxi Sunlong أُطلق في نوفمبر 2026، بمساحة شحن 8 أمتار مكعبة وأبواب خلفية تنفتح 270° وارتفاع تحميل منخفض يبلغ 606 مم، ومدى 350 كم وفق CLTC ببطارية CATL.",
      ru: "Электрический фургон Guangxi Sunlong, представленный в ноябре 2026 года: грузовой отсек 8 м³, задние двери с открытием на 270°, низкая погрузочная высота 606 мм и запас хода 350 км по CLTC на батарее CATL.",
    },
    rangeKm: 350, batteryKwh: 53.58, catl: true, powerKw: 75, torqueNm: 230,
    dimensions: "5475 × 1750 × 2095", wheelbaseMm: 3555, cargoBox: "3410 × 1545 × 1520", cargoVolume: "8 m³",
    charging: { minutes: 15 },
    msrp: 103800, msrpRange: [96800, 108800],
    photos: ["vorvan-v8/1.jpg"], sourceUrl: "https://chejiahao.autohome.com.cn/info/26988528",
  },
  {
    slug: "foton-view-i9", reference: "GS-FT-I9",
    brand: "Foton", model: "View i9", variant: "Cargo Van",
    name: { zh: "风景i9 厢货", fr: "View i9 Fourgon", ar: "View i9 فان بضائع", ru: "View i9 фургон" },
    bodyType: "ev-van", seats: 2, modelYear: 2026, version: "2026 i9 Cargo, EVE battery, flat roof, long wheelbase",
    description: {
      en: "A modern electric panel van with a 125 kW motor, 350 km CLTC range and a 3.1 m cargo area. Six- and nine-seat passenger versions are also available.",
      zh: "新一代纯电动厢式货车，电机功率125千瓦，CLTC续航350公里，货箱长约3.1米。另有6座、9座客运版。",
      fr: "Fourgon électrique moderne avec un moteur de 125 kW, 350 km d’autonomie CLTC et un espace de chargement de 3,1 m. Existe aussi en versions passagers 6 et 9 places.",
      ar: "فان بضائع كهربائي حديث بمحرك 125 كيلوواط ومدى 350 كم وفق CLTC ومساحة شحن بطول 3.1 متر. تتوفر أيضًا نسختا ركاب بستة وتسعة مقاعد.",
      ru: "Современный электрический фургон с мотором 125 кВт, запасом хода 350 км по CLTC и грузовым отсеком 3,1 м. Есть пассажирские версии на 6 и 9 мест.",
    },
    rangeKm: 350, batteryKwh: 50.23, powerKw: 125, torqueNm: 245, topSpeedKmh: 100,
    dimensions: "5195 × 1810 × 1960", wheelbaseMm: 3400, cargoBox: "3100 × 1760 × 1450",
    charging: { minutes: 36, window: "20–80%" },
    msrp: 116800, msrpRange: [116800, 190000],
    photos: ["foton-view-i9/1.jpg"], sourceUrl: "https://car.autohome.com.cn/config/series/7940.html",
  },
  {
    slug: "foton-xiangling-u8", reference: "GS-FT-U8",
    brand: "Foton", model: "Xiangling U8", variant: "Cargo Van",
    name: { zh: "祥菱U8 货运版", fr: "Xiangling U8 Fourgon", ar: "Xiangling U8 فان بضائع", ru: "Xiangling U8 фургон" },
    bodyType: "ev-van", seats: 2, modelYear: 2026, version: "2026 U8 Cargo, EVE battery",
    description: {
      en: "An electric panel van with about 8 m³ of cargo space and 360 km CLTC range. Larger 60.37 kWh (420 km) and 66.67 kWh (508 km) batteries are available.",
      zh: "纯电动封闭厢式货车，货厢约8立方米，CLTC续航360公里。可选60.37千瓦时（420公里）和66.67千瓦时（508公里）大电池。",
      fr: "Fourgon électrique offrant environ 8 m³ de chargement et 360 km d’autonomie CLTC. Des batteries plus grandes de 60,37 kWh (420 km) et 66,67 kWh (508 km) sont disponibles.",
      ar: "فان بضائع كهربائي بمساحة شحن تقارب 8 أمتار مكعبة ومدى 360 كم وفق CLTC. تتوفر بطاريات أكبر بسعة 60.37 كيلوواط ساعة (420 كم) و66.67 كيلوواط ساعة (508 كم).",
      ru: "Электрический фургон с грузовым отсеком около 8 м³ и запасом хода 360 км по CLTC. Доступны батареи большей ёмкости: 60,37 кВт·ч (420 км) и 66,67 кВт·ч (508 км).",
    },
    photoNote: PHOTO_PASSENGER,
    rangeKm: 360, batteryKwh: 50.23, powerKw: 100, torqueNm: 225,
    dimensions: "5205 × 1810 × 1960", wheelbaseMm: 3400, cargoBox: "3100 × 1760 × 1450", cargoVolume: "8 m³",
    charging: { minutes: 15, window: "30–80%" },
    msrp: 106900, msrpRange: [106900, 155900],
    photos: ["foton-xiangling-u8/1.jpg"], sourceUrl: "https://car.autohome.com.cn/config/series/8573.html",
  },
  {
    slug: "foton-xiangling-u7", reference: "GS-FT-U7",
    brand: "Foton", model: "Xiangling U7", variant: "Cargo Van",
    name: { zh: "祥菱U7 货运版", fr: "Xiangling U7 Fourgon", ar: "Xiangling U7 فان بضائع", ru: "Xiangling U7 фургон" },
    bodyType: "ev-van", seats: 2, modelYear: 2026, version: "2026 U7 Cargo, EVE battery",
    description: {
      en: "A compact electric panel van with 7.2 m³ of cargo space and 300 km CLTC range, shorter for easy city parking. 50.23 kWh (360 km) and 43.53 kWh (320 km) batteries are also available.",
      zh: "紧凑型纯电动封闭厢式货车，货厢7.2立方米，CLTC续航300公里，车身较短，便于城市停车。另有50.23千瓦时（360公里）和43.53千瓦时（320公里）电池可选。",
      fr: "Fourgon électrique compact de 7,2 m³ et 300 km d’autonomie CLTC, plus court pour se garer facilement en ville. Batteries de 50,23 kWh (360 km) et 43,53 kWh (320 km) également disponibles.",
      ar: "فان بضائع كهربائي مدمج بمساحة شحن 7.2 متر مكعب ومدى 300 كم وفق CLTC، وهو أقصر لسهولة الركن في المدينة. تتوفر أيضًا بطاريتان بسعة 50.23 كيلوواط ساعة (360 كم) و43.53 كيلوواط ساعة (320 كم).",
      ru: "Компактный электрический фургон с грузовым отсеком 7,2 м³ и запасом хода 300 км по CLTC, короче для удобной парковки в городе. Также доступны батареи 50,23 кВт·ч (360 км) и 43,53 кВт·ч (320 км).",
    },
    photoNote: PHOTO_PASSENGER,
    rangeKm: 300, batteryKwh: 40.18, powerKw: 100, torqueNm: 225,
    dimensions: "4905 × 1810 × 1960", wheelbaseMm: 3100, cargoBox: "2800 × 1760 × 1450", cargoVolume: "7.2 m³",
    charging: { minutes: 16, window: "30–80%" },
    msrp: 98900, msrpRange: [98900, 127900],
    photos: ["foton-xiangling-u7/1.jpg"], sourceUrl: "https://car.autohome.com.cn/config/series/8227.html",
  },
];

export const electricCommercialVehicles: Vehicle[] = entries.map(build);
