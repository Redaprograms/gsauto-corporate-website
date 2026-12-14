/**
 * Ports and sea lanes for the tracking map. A shipment whose From and To
 * match a port here (by name or alias) gets its route drawn along the sea
 * lanes, and an estimated position of the ship from its departure and arrival
 * dates. Coordinates are approximate (map scale). To add a port: give it a
 * name, aliases, coordinates and the sea point(s) it is reached from.
 */
import { distanceKm } from "./geo.ts";

type LonLat = [number, number];

export interface Port {
  id: string;
  /** Shown on the map and offered in the admin form. */
  name: string;
  aliases: string[];
  at: LonLat;
  /** Sea points the port is reached from. */
  via: string[];
}

/**
 * Points at sea (lon, lat). Those with a place (a key of track.places in
 * messages/*.json) are mentioned when a ship passes them.
 */
const SEA: Record<string, { at: LonLat; place?: string }> = {
  bohai: { at: [119.6, 38.6] },
  bohaiStrait: { at: [121.1, 38.3] },
  yellowN: { at: [123.0, 37.4] },
  yellow: { at: [123.0, 35.5], place: "yellowSea" },
  ecs: { at: [124.0, 30.5], place: "eastChinaSea" },
  korea: { at: [129.2, 34.4], place: "koreaStrait" },
  japanSea: { at: [133.0, 40.5], place: "seaOfJapan" },
  taiwan: { at: [119.6, 24.0], place: "taiwanStrait" },
  luzon: { at: [121.0, 20.6], place: "luzonStrait" },
  scsN: { at: [115.5, 20.6], place: "southChinaSea" },
  scs: { at: [112.5, 12.0], place: "southChinaSea" },
  scsS: { at: [107.5, 5.0] },
  java: { at: [107.5, -5.0], place: "javaSea" },
  singapore: { at: [104.2, 1.2], place: "singaporeStrait" },
  malacca: { at: [100.9, 2.8], place: "malaccaStrait" },
  malaccaN: { at: [97.5, 6.3] },
  aceh: { at: [94.5, 6.3] },
  andaman: { at: [96.5, 13.0], place: "andamanSea" },
  bengal: { at: [88.0, 15.0], place: "bayOfBengal" },
  sriLanka: { at: [80.5, 5.3], place: "sriLanka" },
  arabian: { at: [63.0, 15.0], place: "arabianSea" },
  oman: { at: [59.5, 24.0], place: "gulfOfOman" },
  hormuz: { at: [56.6, 26.4], place: "hormuz" },
  gulfE: { at: [55.4, 26.0] },
  gulf: { at: [51.5, 27.0], place: "gulf" },
  gulfN: { at: [49.0, 29.0] },
  aden: { at: [48.0, 12.5], place: "gulfOfAden" },
  bab: { at: [43.4, 12.6], place: "babElMandeb" },
  redS: { at: [41.0, 16.5], place: "redSea" },
  redN: { at: [36.5, 24.0], place: "redSea" },
  suezGulf: { at: [33.4, 28.0] },
  aqabaGulf: { at: [34.6, 28.2] },
  suez: { at: [32.55, 30.0], place: "suezCanal" },
  portSaid: { at: [32.3, 31.5] },
  medE: { at: [30.5, 33.3], place: "mediterranean" },
  cyprusS: { at: [33.8, 34.0] },
  cyprusE: { at: [34.9, 35.6] },
  creteS: { at: [25.0, 34.2] },
  aegeanS: { at: [23.5, 36.5] },
  aegean: { at: [25.0, 38.5], place: "aegeanSea" },
  dardanelles: { at: [26.1, 40.0] },
  bosporus: { at: [29.05, 41.1], place: "bosporus" },
  blackW: { at: [30.0, 43.3] },
  black: { at: [33.5, 43.0], place: "blackSea" },
  medC: { at: [17.0, 35.5], place: "mediterranean" },
  sicily: { at: [11.8, 37.2] },
  medW: { at: [6.0, 37.8] },
  alboran: { at: [-1.5, 36.2] },
  gibraltar: { at: [-5.6, 35.95], place: "gibraltar" },
  portugal: { at: [-9.6, 37.0] },
  finisterre: { at: [-10.0, 43.2] },
  ushant: { at: [-5.8, 48.6] },
  channel: { at: [-1.0, 50.2], place: "englishChannel" },
  dover: { at: [1.7, 51.1] },
  scheldt: { at: [3.5, 51.45] },
  northSea: { at: [4.3, 53.6], place: "northSea" },
  germanBight: { at: [7.8, 54.0] },
  northSeaN: { at: [6.5, 56.5] },
  skagen: { at: [10.6, 58.0] },
  oresund: { at: [12.75, 55.7] },
  baltic: { at: [15.0, 55.6], place: "balticSea" },
  balticE: { at: [19.8, 57.0] },
  balticN: { at: [21.0, 58.9] },
  finland: { at: [24.5, 59.8], place: "gulfOfFinland" },
  morocco: { at: [-9.0, 34.5] },
  canary: { at: [-13.0, 28.3], place: "canaryIslands" },
  blanc: { at: [-18.5, 20.5] },
  dakarOff: { at: [-18.0, 14.3] },
  sierra: { at: [-14.5, 7.5] },
  liberia: { at: [-9.0, 4.2] },
  ivory: { at: [-4.0, 4.5] },
  ghana: { at: [0.5, 5.0] },
  benin: { at: [2.5, 5.6] },
  guinea: { at: [5.0, 3.0], place: "gulfOfGuinea" },
  biafra: { at: [8.0, 3.0] },
  gabon: { at: [8.5, -1.0] },
  congo: { at: [11.0, -5.0] },
  angola: { at: [12.5, -8.8] },
  namibia: { at: [13.0, -23.0] },
  cape: { at: [18.5, -35.0], place: "capeOfGoodHope" },
  agulhas: { at: [22.0, -35.5] },
  eastCape: { at: [27.0, -34.0] },
  durbanOff: { at: [31.8, -30.0] },
  maputoOff: { at: [33.5, -26.0] },
  mozambique: { at: [40.0, -18.0], place: "mozambiqueChannel" },
  madagascarE: { at: [50.5, -18.0] },
  madagascarS: { at: [45.5, -27.5] },
  eastAfrica: { at: [41.0, -8.0] },
  kenyaOff: { at: [41.0, -4.5] },
  somalia: { at: [50.0, 3.0] },
  guardafui: { at: [52.5, 10.0] },
  indianC: { at: [72.0, -5.0], place: "indianOcean" },
  indianS: { at: [60.0, -22.0], place: "indianOcean" },
  brazilNE: { at: [-34.0, -5.5] },
  bahia: { at: [-38.0, -13.5] },
  santosOff: { at: [-46.0, -24.5] },
  uruguay: { at: [-54.0, -35.5] },
  plata: { at: [-56.5, -35.0] },
  atlantic: { at: [-45.0, 25.0], place: "atlanticOcean" },
  mona: { at: [-67.8, 18.2] },
  caribbean: { at: [-74.0, 14.5], place: "caribbeanSea" },
  colonOff: { at: [-79.5, 10.0] },
  balboa: { at: [-79.55, 8.9], place: "panamaCanal" },
  panamaPac: { at: [-80.0, 7.0] },
  centralAmPac: { at: [-92.0, 12.0] },
  manzanilloOff: { at: [-104.6, 18.8] },
  peruOff: { at: [-78.0, -12.0] },
  chileOff: { at: [-75.0, -30.0] },
  pacificSE: { at: [-90.0, -10.0] },
  pacificE: { at: [-120.0, 5.0], place: "pacificOcean" },
  pacificC: { at: [-170.0, 15.0], place: "pacificOcean" },
  pacificW: { at: [145.0, 25.0], place: "pacificOcean" },
  philippineSea: { at: [130.0, 15.0], place: "philippineSea" },
  guineaN: { at: [145.0, 5.0] },
  solomonE: { at: [165.0, -12.0] },
  coral: { at: [157.0, -25.0], place: "coralSea" },
  sydneyOff: { at: [151.6, -33.9] },
  bass: { at: [149.5, -39.0] },
  melbourneOff: { at: [144.6, -38.6] },
  tasman: { at: [175.0, -33.0] },
};

const LANES: [string, string][] = [
  ["bohai", "bohaiStrait"], ["bohaiStrait", "yellowN"], ["yellowN", "yellow"], ["yellow", "ecs"], ["ecs", "korea"], ["korea", "japanSea"],
  ["ecs", "taiwan"], ["taiwan", "scsN"], ["ecs", "luzon"], ["taiwan", "luzon"], ["luzon", "scsN"], ["scsN", "scs"], ["scs", "scsS"], ["scsS", "singapore"],
  ["singapore", "java"], ["singapore", "malacca"], ["malacca", "malaccaN"], ["malaccaN", "aceh"], ["malaccaN", "andaman"], ["andaman", "bengal"],
  ["aceh", "sriLanka"], ["aceh", "bengal"], ["bengal", "sriLanka"], ["sriLanka", "arabian"], ["arabian", "oman"], ["oman", "hormuz"], ["hormuz", "gulfE"],
  ["gulfE", "gulf"], ["gulf", "gulfN"], ["arabian", "aden"], ["aden", "bab"], ["bab", "redS"], ["redS", "redN"], ["redN", "suezGulf"], ["redN", "aqabaGulf"],
  ["suezGulf", "suez"], ["suez", "portSaid"], ["portSaid", "medE"], ["portSaid", "cyprusS"], ["cyprusS", "cyprusE"], ["medE", "creteS"], ["creteS", "aegeanS"],
  ["aegeanS", "aegean"], ["aegean", "dardanelles"], ["dardanelles", "bosporus"], ["bosporus", "blackW"], ["blackW", "black"], ["creteS", "medC"],
  ["medC", "sicily"], ["sicily", "medW"], ["medW", "alboran"], ["alboran", "gibraltar"], ["gibraltar", "portugal"], ["portugal", "finisterre"],
  ["finisterre", "ushant"], ["ushant", "channel"], ["channel", "dover"], ["dover", "scheldt"], ["dover", "northSea"], ["northSea", "germanBight"],
  ["northSea", "northSeaN"], ["northSeaN", "skagen"], ["skagen", "oresund"], ["oresund", "baltic"], ["baltic", "balticE"], ["balticE", "balticN"],
  ["balticN", "finland"], ["gibraltar", "morocco"], ["morocco", "canary"], ["canary", "blanc"], ["blanc", "dakarOff"], ["dakarOff", "sierra"],
  ["sierra", "liberia"], ["liberia", "ivory"], ["ivory", "ghana"], ["ghana", "benin"], ["benin", "guinea"], ["ghana", "guinea"], ["guinea", "biafra"],
  ["guinea", "gabon"], ["biafra", "gabon"], ["gabon", "congo"], ["congo", "angola"], ["angola", "namibia"], ["namibia", "cape"], ["cape", "agulhas"],
  ["agulhas", "eastCape"], ["eastCape", "durbanOff"], ["durbanOff", "maputoOff"], ["maputoOff", "mozambique"], ["mozambique", "eastAfrica"],
  ["durbanOff", "madagascarS"], ["madagascarS", "indianS"], ["madagascarS", "madagascarE"], ["madagascarE", "indianS"], ["madagascarE", "eastAfrica"],
  ["eastAfrica", "kenyaOff"], ["kenyaOff", "somalia"], ["somalia", "guardafui"], ["guardafui", "aden"], ["guardafui", "arabian"], ["kenyaOff", "indianC"],
  ["sriLanka", "indianC"], ["indianC", "indianS"], ["aceh", "indianC"], ["dakarOff", "brazilNE"], ["brazilNE", "bahia"], ["bahia", "santosOff"],
  ["santosOff", "uruguay"], ["uruguay", "plata"], ["cape", "santosOff"], ["canary", "atlantic"], ["atlantic", "mona"], ["mona", "caribbean"],
  ["caribbean", "colonOff"], ["colonOff", "balboa"], ["balboa", "panamaPac"], ["panamaPac", "centralAmPac"], ["centralAmPac", "manzanilloOff"],
  ["panamaPac", "peruOff"], ["peruOff", "chileOff"], ["pacificSE", "peruOff"], ["pacificE", "pacificSE"], ["pacificE", "manzanilloOff"],
  ["pacificE", "centralAmPac"], ["pacificC", "pacificE"], ["pacificW", "pacificC"], ["ecs", "pacificW"], ["korea", "pacificW"], ["ecs", "philippineSea"],
  ["luzon", "philippineSea"], ["philippineSea", "pacificW"], ["philippineSea", "guineaN"], ["guineaN", "solomonE"], ["solomonE", "coral"],
  ["coral", "sydneyOff"], ["sydneyOff", "bass"], ["bass", "melbourneOff"], ["coral", "tasman"], ["solomonE", "tasman"],
];

export const PORTS: Port[] = [
  // China
  { id: "nansha", name: "Guangzhou (Nansha), China", aliases: ["guangzhou", "nansha", "canton", "广州", "南沙", "黄埔", "huangpu", "قوانغتشو", "نانشا", "гуанчжоу", "наньша"], at: [113.68, 22.65], via: ["scsN"] },
  { id: "shenzhen", name: "Shenzhen, China", aliases: ["shenzhen", "yantian", "shekou", "深圳", "盐田", "蛇口"], at: [113.9, 22.5], via: ["scsN"] },
  { id: "hongkong", name: "Hong Kong, China", aliases: ["hong kong", "香港"], at: [114.17, 22.3], via: ["scsN"] },
  { id: "xiamen", name: "Xiamen, China", aliases: ["xiamen", "厦门"], at: [118.07, 24.45], via: ["taiwan"] },
  { id: "shanghai", name: "Shanghai, China", aliases: ["shanghai", "上海", "海通", "شنغهاي", "шанхай"], at: [121.6, 31.35], via: ["ecs"] },
  { id: "ningbo", name: "Ningbo, China", aliases: ["ningbo", "宁波", "zhoushan", "舟山"], at: [121.85, 29.93], via: ["ecs"] },
  { id: "lianyungang", name: "Lianyungang, China", aliases: ["lianyungang", "连云港"], at: [119.45, 34.75], via: ["yellow"] },
  { id: "qingdao", name: "Qingdao, China", aliases: ["qingdao", "青岛"], at: [120.32, 36.07], via: ["yellow"] },
  { id: "tianjin", name: "Tianjin, China", aliases: ["tianjin", "天津", "xingang", "تيانجين", "тяньцзинь"], at: [117.78, 38.98], via: ["bohai"] },
  { id: "dalian", name: "Dalian, China", aliases: ["dalian", "大连"], at: [121.65, 38.93], via: ["yellowN"] },
  // East and South-East Asia
  { id: "busan", name: "Busan, South Korea", aliases: ["busan", "釜山"], at: [129.04, 35.1], via: ["korea"] },
  { id: "vladivostok", name: "Vladivostok, Russia", aliases: ["vladivostok", "владивосток", "海参崴", "符拉迪沃斯托克"], at: [131.9, 43.1], via: ["japanSea"] },
  { id: "manila", name: "Manila, Philippines", aliases: ["manila", "马尼拉"], at: [120.95, 14.6], via: ["scs"] },
  { id: "hochiminh", name: "Ho Chi Minh City, Vietnam", aliases: ["ho chi minh", "saigon", "胡志明"], at: [106.75, 10.77], via: ["scsS"] },
  { id: "laemchabang", name: "Laem Chabang, Thailand", aliases: ["laem chabang", "bangkok", "林查班", "曼谷"], at: [100.88, 13.08], via: ["scsS"] },
  { id: "singapore", name: "Singapore", aliases: ["singapore", "新加坡"], at: [103.8, 1.26], via: ["singapore"] },
  { id: "portklang", name: "Port Klang, Malaysia", aliases: ["port klang", "klang", "巴生"], at: [101.38, 3.0], via: ["malacca"] },
  { id: "jakarta", name: "Jakarta, Indonesia", aliases: ["jakarta", "tanjung priok", "雅加达"], at: [106.88, -6.1], via: ["java"] },
  { id: "yangon", name: "Yangon, Myanmar", aliases: ["yangon", "rangoon", "仰光"], at: [96.17, 16.77], via: ["andaman"] },
  { id: "chittagong", name: "Chittagong, Bangladesh", aliases: ["chittagong", "chattogram", "吉大港"], at: [91.8, 22.3], via: ["bengal"] },
  { id: "colombo", name: "Colombo, Sri Lanka", aliases: ["colombo", "科伦坡"], at: [79.85, 6.95], via: ["sriLanka"] },
  { id: "karachi", name: "Karachi, Pakistan", aliases: ["karachi", "卡拉奇"], at: [66.98, 24.8], via: ["arabian"] },
  // Middle East
  { id: "jebelali", name: "Jebel Ali (Dubai), UAE", aliases: ["jebel ali", "dubai", "dubaï", "uae", "迪拜", "杰贝阿里", "阿联酋", "جبل علي", "دبي", "джебель али", "дубай"], at: [55.06, 25.01], via: ["gulfE"] },
  { id: "sohar", name: "Sohar, Oman", aliases: ["sohar", "oman", "苏哈尔", "صحار"], at: [56.6, 24.5], via: ["oman"] },
  { id: "bandarabbas", name: "Bandar Abbas, Iran", aliases: ["bandar abbas", "阿巴斯"], at: [56.2, 27.15], via: ["hormuz"] },
  { id: "hamad", name: "Hamad (Doha), Qatar", aliases: ["hamad", "doha", "qatar", "多哈", "الدوحة", "حمد", "доха"], at: [51.6, 25.0], via: ["gulf"] },
  { id: "dammam", name: "Dammam, Saudi Arabia", aliases: ["dammam", "达曼", "الدمام", "даммам"], at: [50.2, 26.5], via: ["gulf"] },
  { id: "kuwait", name: "Shuwaikh, Kuwait", aliases: ["kuwait", "koweït", "shuwaikh", "科威特", "الكويت", "кувейт"], at: [47.93, 29.35], via: ["gulfN"] },
  { id: "ummqasr", name: "Umm Qasr, Iraq", aliases: ["umm qasr", "iraq", "basra", "乌姆盖斯尔", "伊拉克", "أم قصر", "البصرة"], at: [47.95, 30.03], via: ["gulfN"] },
  { id: "jeddah", name: "Jeddah, Saudi Arabia", aliases: ["jeddah", "jedda", "djeddah", "吉达", "جدة", "джидда"], at: [39.17, 21.47], via: ["redS", "redN"] },
  { id: "aqaba", name: "Aqaba, Jordan", aliases: ["aqaba", "jordan", "亚喀巴", "العقبة", "акаба"], at: [35.0, 29.5], via: ["aqabaGulf"] },
  { id: "mersin", name: "Mersin, Turkey", aliases: ["mersin", "梅尔辛"], at: [34.65, 36.8], via: ["cyprusE"] },
  { id: "alexandria", name: "Alexandria, Egypt", aliases: ["alexandria", "alexandrie", "亚历山大", "الإسكندرية", "александрия"], at: [29.88, 31.2], via: ["medE"] },
  // Black Sea, Caucasus, Russia (west)
  { id: "novorossiysk", name: "Novorossiysk, Russia", aliases: ["novorossiysk", "новороссийск", "新罗西斯克"], at: [37.78, 44.72], via: ["black"] },
  { id: "poti", name: "Poti, Georgia", aliases: ["poti", "georgia", "波季"], at: [41.65, 42.15], via: ["black"] },
  { id: "constanta", name: "Constanța, Romania", aliases: ["constanta", "constanța", "康斯坦察"], at: [28.65, 44.17], via: ["blackW"] },
  { id: "stpetersburg", name: "St Petersburg, Russia", aliases: ["st petersburg", "saint petersburg", "санкт-петербург", "圣彼得堡"], at: [30.2, 59.9], via: ["finland"] },
  // Africa
  { id: "djibouti", name: "Djibouti", aliases: ["djibouti", "吉布提"], at: [43.15, 11.6], via: ["bab"] },
  { id: "portsudan", name: "Port Sudan, Sudan", aliases: ["port sudan", "苏丹港"], at: [37.22, 19.6], via: ["redS", "redN"] },
  { id: "mombasa", name: "Mombasa, Kenya", aliases: ["mombasa", "蒙巴萨"], at: [39.67, -4.05], via: ["kenyaOff"] },
  { id: "daressalaam", name: "Dar es Salaam, Tanzania", aliases: ["dar es salaam", "达累斯萨拉姆"], at: [39.3, -6.82], via: ["eastAfrica"] },
  { id: "maputo", name: "Maputo, Mozambique", aliases: ["maputo", "马普托"], at: [32.57, -25.97], via: ["maputoOff"] },
  { id: "durban", name: "Durban, South Africa", aliases: ["durban", "德班"], at: [31.03, -29.87], via: ["durbanOff"] },
  { id: "toamasina", name: "Toamasina, Madagascar", aliases: ["toamasina", "tamatave", "图阿马西纳"], at: [49.4, -18.15], via: ["madagascarE"] },
  { id: "luanda", name: "Luanda, Angola", aliases: ["luanda", "罗安达"], at: [13.23, -8.8], via: ["angola"] },
  { id: "pointenoire", name: "Pointe-Noire, Congo", aliases: ["pointe-noire", "pointe noire", "黑角"], at: [11.85, -4.78], via: ["congo"] },
  { id: "douala", name: "Douala, Cameroon", aliases: ["douala", "杜阿拉"], at: [9.7, 4.05], via: ["biafra"] },
  { id: "lagos", name: "Lagos, Nigeria", aliases: ["lagos", "apapa", "tin can", "拉各斯"], at: [3.38, 6.43], via: ["benin"] },
  { id: "cotonou", name: "Cotonou, Benin", aliases: ["cotonou", "科托努"], at: [2.43, 6.35], via: ["benin"] },
  { id: "lome", name: "Lomé, Togo", aliases: ["lome", "lomé", "洛美"], at: [1.28, 6.13], via: ["benin", "ghana"] },
  { id: "tema", name: "Tema, Ghana", aliases: ["tema", "ghana", "accra", "特马"], at: [0.02, 5.63], via: ["ghana"] },
  { id: "abidjan", name: "Abidjan, Côte d’Ivoire", aliases: ["abidjan", "阿比让"], at: [-4.0, 5.25], via: ["ivory"] },
  { id: "conakry", name: "Conakry, Guinea", aliases: ["conakry", "科纳克里"], at: [-13.7, 9.5], via: ["sierra"] },
  { id: "dakar", name: "Dakar, Senegal", aliases: ["dakar", "达喀尔"], at: [-17.43, 14.68], via: ["dakarOff"] },
  { id: "casablanca", name: "Casablanca, Morocco", aliases: ["casablanca", "卡萨布兰卡", "الدار البيضاء"], at: [-7.6, 33.6], via: ["morocco"] },
  { id: "algiers", name: "Algiers, Algeria", aliases: ["algiers", "alger", "阿尔及尔", "الجزائر"], at: [3.07, 36.77], via: ["medW"] },
  // Europe
  { id: "piraeus", name: "Piraeus, Greece", aliases: ["piraeus", "比雷埃夫斯"], at: [23.63, 37.94], via: ["aegeanS"] },
  { id: "antwerp", name: "Antwerp, Belgium", aliases: ["antwerp", "anvers", "安特卫普"], at: [4.33, 51.27], via: ["scheldt"] },
  { id: "rotterdam", name: "Rotterdam, Netherlands", aliases: ["rotterdam", "鹿特丹"], at: [4.05, 51.95], via: ["dover"] },
  { id: "bremerhaven", name: "Bremerhaven, Germany", aliases: ["bremerhaven", "不来梅"], at: [8.57, 53.55], via: ["germanBight"] },
  { id: "hamburg", name: "Hamburg, Germany", aliases: ["hamburg", "汉堡"], at: [9.95, 53.54], via: ["germanBight"] },
  // Americas
  { id: "colon", name: "Colón, Panama", aliases: ["colon", "colón", "科隆"], at: [-79.9, 9.36], via: ["colonOff"] },
  { id: "cartagena", name: "Cartagena, Colombia", aliases: ["cartagena", "卡塔赫纳"], at: [-75.53, 10.4], via: ["caribbean"] },
  { id: "manzanillo", name: "Manzanillo, Mexico", aliases: ["manzanillo", "曼萨尼约"], at: [-104.32, 19.05], via: ["manzanilloOff"] },
  { id: "callao", name: "Callao, Peru", aliases: ["callao", "lima", "卡亚俄"], at: [-77.15, -12.05], via: ["peruOff"] },
  { id: "sanantonio", name: "San Antonio, Chile", aliases: ["san antonio", "valparaiso", "圣安东尼奥"], at: [-71.62, -33.58], via: ["chileOff"] },
  { id: "santos", name: "Santos, Brazil", aliases: ["santos", "桑托斯"], at: [-46.3, -23.98], via: ["santosOff"] },
  { id: "buenosaires", name: "Buenos Aires, Argentina", aliases: ["buenos aires", "布宜诺斯艾利斯"], at: [-58.37, -34.6], via: ["plata"] },
  // Oceania
  { id: "sydney", name: "Sydney, Australia", aliases: ["sydney", "悉尼"], at: [151.25, -33.85], via: ["sydneyOff"] },
  { id: "melbourne", name: "Melbourne, Australia", aliases: ["melbourne", "墨尔本"], at: [144.92, -37.84], via: ["melbourneOff"] },
  { id: "auckland", name: "Auckland, New Zealand", aliases: ["auckland", "奥克兰"], at: [174.77, -36.84], via: ["tasman"] },
];

const simple = (text: string) => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The port a typed place refers to ("Nansha", "Jebel Ali, UAE", "迪拜"…), or null. */
export function findPort(text: string | null | undefined): Port | null {
  if (!text) return null;
  const typed = ` ${simple(text)} `;
  for (const port of PORTS) {
    if (simple(port.name) === typed.trim()) return port;
  }
  // The longest alias found wins ("hong kong" before "kong").
  let best: { port: Port; length: number } | null = null;
  for (const port of PORTS) {
    for (const alias of port.aliases) {
      const a = simple(alias);
      const found = /^[a-z0-9 ]+$/.test(a) ? typed.includes(` ${a} `) : typed.includes(a);
      if (found && (!best || a.length > best.length)) best = { port, length: a.length };
    }
  }
  return best?.port ?? null;
}

// ------------------------------------------------------------------ routes

export interface RoutePoint {
  at: LonLat;
  /** A named place passed on the way (sea, strait, canal): a key of track.places. */
  place?: string;
}

/** The shortest way by sea between two ports (Dijkstra over the sea lanes). */
export function seaRoute(from: Port, to: Port): RoutePoint[] {
  if (from.id === to.id) return [{ at: from.at }];
  const neighbours = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    neighbours.set(a, [...(neighbours.get(a) ?? []), b]);
    neighbours.set(b, [...(neighbours.get(b) ?? []), a]);
  };
  for (const [a, b] of LANES) link(a, b);
  for (const port of [from, to]) for (const v of port.via) link(`port:${port.id}`, v);
  const where = (key: string): LonLat => (key.startsWith("port:") ? (key === `port:${from.id}` ? from.at : to.at) : SEA[key]!.at);

  const start = `port:${from.id}`;
  const goal = `port:${to.id}`;
  const distance = new Map<string, number>([[start, 0]]);
  const previous = new Map<string, string>();
  const open = new Set([start]);
  while (open.size) {
    let current = "";
    for (const key of open) if (!current || distance.get(key)! < distance.get(current)!) current = key;
    open.delete(current);
    if (current === goal) break;
    for (const next of neighbours.get(current) ?? []) {
      const d = distance.get(current)! + distanceKm(where(current), where(next));
      if (d < (distance.get(next) ?? Infinity)) {
        distance.set(next, d);
        previous.set(next, current);
        open.add(next);
      }
    }
  }
  if (!previous.has(goal)) return [{ at: from.at }, { at: to.at }];
  const keys = [goal];
  while (keys[0] !== start) keys.unshift(previous.get(keys[0]!)!);

  // Longitudes made continuous, so a route across the Pacific is drawn the short way.
  const points: RoutePoint[] = [];
  for (const key of keys) {
    const [lon, lat] = where(key);
    const before = points.at(-1)?.at[0];
    const shifted = before === undefined ? lon : lon + 360 * Math.round((before - lon) / 360);
    points.push({ at: [shifted, lat], place: key.startsWith("port:") ? undefined : SEA[key]!.place });
  }
  return points;
}

/** Length of a route in km. */
export const routeKm = (route: RoutePoint[]) => route.slice(1).reduce((sum, p, i) => sum + distanceKm(route[i]!.at, p.at), 0);

/** The point a fraction (0–1) of the way along a route, and the last place passed (a key of track.places). */
export function alongRoute(route: RoutePoint[], fraction: number): { at: LonLat; passed: string | null } {
  const total = routeKm(route);
  let left = Math.max(0, Math.min(1, fraction)) * total;
  let passed: string | null = null;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!;
    const b = route[i]!;
    if (a.place) passed = a.place;
    const leg = distanceKm(a.at, b.at);
    if (left <= leg || i === route.length - 1) {
      const t = leg ? Math.min(1, left / leg) : 1;
      if (t >= 1 && b.place) passed = b.place;
      return { at: [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t], passed };
    }
    left -= leg;
  }
  return { at: route.at(-1)!.at, passed };
}
