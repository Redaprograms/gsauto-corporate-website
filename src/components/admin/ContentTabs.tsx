"use client";

import { lotState } from "@/lib/content/records";
import { textIn, type LocalizedText } from "@/lib/stock/records";
import { cn } from "@/lib/utils";
import { MALL_CATEGORIES, NEWS_CATEGORIES, type MallCategory, type NewsCategory } from "@/types/commerce";
import { ContentPanel, LocalizedField, type ContentConfig, type Item } from "./ContentPanel";
import { Field, inputClass } from "./ui";

/** The News (新闻), Bids (竞拍) and Mall (商城) tabs. */

const text = (item: Item | null, key: string) => ({ ...((item?.[key] as LocalizedText | undefined) ?? {}) });
const str = (v: unknown) => (v == null ? "" : String(v));
const num = (v: string) => (v.trim() === "" ? null : Number(v));
const usd = (n: unknown) => (typeof n === "number" ? `US$ ${n.toLocaleString("en-US")}` : "价格面议 · On request");

// ------------------------------------------------------------------ news

const NEWS_NAMES: Record<NewsCategory, string> = { company: "公司新闻 · Company news", industry: "行业资讯 · Industry news", guides: "出口指南 · Export guides" };

interface NewsForm {
  category: NewsCategory;
  date: string;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
  hidden: boolean;
}

const today = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

const newsConfig: ContentConfig<NewsForm> = {
  kind: "news",
  photoKey: "news",
  title: "新闻",
  en: "News",
  add: "添加新闻 · Add an article",
  intro: (
    <>
      网站的“新闻”页面按日期显示，最新的在前。
      <br />
      <span className="text-steel-500">The website’s News page shows them by date, newest first.</span>
    </>
  ),
  sitePath: (id) => `/zh/news/${id}`,
  photoHint: (
    <>
      第一张（封面）显示在新闻列表和文章顶部，其他照片显示在正文下方。可一次选择多张。
      <br />
      The first photo (cover) shows in the news list and at the top of the article; the others below the text. Select several at once.
    </>
  ),
  toForm: (item) => ({
    category: (item?.category as NewsCategory) ?? "company",
    date: str(item?.date) || today(),
    title: text(item, "title"),
    summary: text(item, "summary"),
    body: text(item, "body"),
    hidden: Boolean(item?.hidden),
  }),
  toPayload: (f) => f,
  row: (item) => ({
    title: textIn(item.title as LocalizedText, "zh") || item.id,
    details: `${str(item.date)} · ${NEWS_NAMES[item.category as NewsCategory] ?? ""}`,
  }),
  confirmDelete: "删除这条新闻？· Delete this article?",
  Fields: ({ form, setForm }) => (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="分类" en="Category" required>
          <select className={inputClass} value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as NewsCategory }))}>
            {NEWS_CATEGORIES.map((c) => (
              <option key={c} value={c}>{NEWS_NAMES[c]}</option>
            ))}
          </select>
        </Field>
        <Field label="日期" en="Date" required>
          <input type="date" required className={inputClass} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
        </Field>
      </div>
      <LocalizedField title="标题" en="Title" required max={160} value={form.title} onChange={(title) => setForm((f) => ({ ...f, title }))} hint="新闻的网址根据英文标题生成，保存后不再改变。· The article’s web address is made from the English title once, when it is added." />
      <LocalizedField title="摘要" en="Summary" max={400} rows={2} value={form.summary} onChange={(summary) => setForm((f) => ({ ...f, summary }))} hint="一两句话，显示在新闻列表中 · One or two sentences, shown in the news list" />
      <LocalizedField title="正文" en="Text" max={20000} rows={12} value={form.body} onChange={(body) => setForm((f) => ({ ...f, body }))} hint="段落之间空一行 · Leave an empty line between paragraphs" />
    </>
  ),
};

// ------------------------------------------------------------------ bids

interface LotForm {
  title: LocalizedText;
  condition: "new" | "used";
  year: string;
  mileageKm: string;
  location: LocalizedText;
  startingBid: string;
  opensAt: string;
  closesAt: string;
  notes: LocalizedText;
  car: string;
  hidden: boolean;
}

/** "2026-12-10T18:00" (China time) from a stored "2026-12-10T18:00:00+08:00", and back. */
const chinaNow = (plusDays = 0) => new Date(Date.now() + 8 * 3600_000 + plusDays * 86_400_000).toISOString().slice(0, 16);
const toInput = (iso: unknown) => str(iso).slice(0, 16);
const fromInput = (value: string) => (value ? `${value.slice(0, 16)}:00+08:00` : "");

const LOT_STATE = {
  upcoming: { text: "未开始 · Upcoming", className: "bg-amber-100 text-amber-900" },
  open: { text: "竞拍中 · Open", className: "bg-emerald-100 text-emerald-800" },
  closed: { text: "已结束 · Closed", className: "bg-porcelain-200 text-ink-700" },
};

const lotsConfig: ContentConfig<LotForm> = {
  kind: "lots",
  photoKey: "lot",
  title: "竞拍",
  en: "Bids",
  add: "添加拍品 · Add a lot",
  intro: (
    <>
      网站的“竞拍”页面显示正在竞拍的拍品（开始时间到截止时间之间），截止后自动消失。客户的出价通过询价表单发送给公司。
      <br />
      <span className="text-steel-500">The website’s Bid page shows the lots open for bids (between the opening and closing times); they disappear by themselves once closed. Bids arrive as inquiries.</span>
    </>
  ),
  sitePath: (id) => `/zh/bid/${id}`,
  photoHint: (
    <>
      照片按顺序显示，“封面”显示在第一张。如果没有照片，使用所选库存车辆的照片。
      <br />
      Photos show in this order, the cover first. Without photos, the chosen stock car’s photos are used.
    </>
  ),
  toForm: (item) => ({
    title: text(item, "title"),
    condition: (item?.condition as "new" | "used") ?? "used",
    year: str(item?.year),
    mileageKm: str(item?.mileageKm),
    location: item ? text(item, "location") : { zh: "广州", en: "Guangzhou" },
    startingBid: str(item?.startingBid),
    opensAt: item ? toInput(item.opensAt) : chinaNow(),
    closesAt: item ? toInput(item.closesAt) : `${chinaNow(7).slice(0, 10)}T18:00`,
    notes: text(item, "notes"),
    car: str(item?.car),
    hidden: Boolean(item?.hidden),
  }),
  toPayload: (f) => ({ ...f, year: num(f.year), mileageKm: num(f.mileageKm), startingBid: num(f.startingBid), opensAt: fromInput(f.opensAt), closesAt: fromInput(f.closesAt) }),
  row: (item) => {
    const state = LOT_STATE[lotState({ opensAt: str(item.opensAt), closesAt: str(item.closesAt) })];
    return {
      title: `${item.id} · ${textIn(item.title as LocalizedText, "zh")}`,
      details: `起拍价 Starting bid ${usd(item.startingBid)} · 截止 Closes ${toInput(item.closesAt).replace("T", " ")}`,
      badge: <span className={cn("rounded-full px-2 py-0.5 text-xs font-normal", state.className)}>{state.text}</span>,
    };
  },
  confirmDelete: "删除这个拍品？· Delete this lot?",
  Fields: ({ form, setForm, extra }) => {
    const cars = (extra.cars as { id: string; name: string }[] | undefined) ?? [];
    const set = (key: keyof LotForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
    return (
      <>
        <LocalizedField title="拍品名称" en="Lot name" required max={120} value={form.title} onChange={(title) => setForm((f) => ({ ...f, title }))} hint="例如“比亚迪 汉 EV 2023款”或“比亚迪 海鸥 × 10 辆” · e.g. “BYD Han EV 2023” or “BYD Seagull × 10”" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="起拍价（美元）" en="Starting bid (USD)" required>
            <input type="number" required min={1} step={1} className={inputClass} value={form.startingBid} onChange={set("startingBid")} />
          </Field>
          <Field label="开始时间" en="Opens" required hint="北京时间 · China time">
            <input type="datetime-local" required className={inputClass} value={form.opensAt} onChange={set("opensAt")} />
          </Field>
          <Field label="截止时间" en="Closes" required hint="北京时间 · China time">
            <input type="datetime-local" required className={inputClass} value={form.closesAt} onChange={set("closesAt")} />
          </Field>
          <Field label="车况" en="Condition" required>
            <select className={inputClass} value={form.condition} onChange={set("condition")}>
              <option value="used">二手车 · Used</option>
              <option value="new">新车 · New</option>
            </select>
          </Field>
          <Field label="库存车辆" en="Stock car" hint="可选：填写库存编号，拍品链接到该车，并使用它的照片和信息 · Optional: links the lot to this car and uses its photos and details">
            <input list="lot-cars" className={inputClass} value={form.car} onChange={set("car")} placeholder="A0123" />
            <datalist id="lot-cars">
              {cars.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </datalist>
          </Field>
          <Field label="年款" en="Model year" hint="留空 = 使用库存车辆的年款 · Empty = the stock car’s">
            <input type="number" min={1990} max={2040} className={inputClass} value={form.year} onChange={set("year")} />
          </Field>
          <Field label="里程（公里）" en="Mileage (km)" hint="留空 = 使用库存车辆的里程 · Empty = the stock car’s">
            <input type="number" min={0} className={inputClass} value={form.mileageKm} onChange={set("mileageKm")} />
          </Field>
        </div>
        <LocalizedField title="所在地（看车地点）" en="Location (where to inspect)" max={80} value={form.location} onChange={(location) => setForm((f) => ({ ...f, location }))} />
        <LocalizedField title="说明" en="Notes" max={1000} rows={4} value={form.notes} onChange={(notes) => setForm((f) => ({ ...f, notes }))} hint="例如车况、配置、数量、付款条件 · e.g. condition, options, quantity, payment terms" />
      </>
    );
  },
};

// ------------------------------------------------------------------ mall

export const MALL_NAMES: Record<MallCategory, string> = {
  "ev-charging": "充电设备 · EV charging",
  "spare-parts": "汽车配件 · Spare parts",
  maintenance: "保养件 · Maintenance parts",
  "tyres-wheels": "轮胎轮毂 · Tyres & wheels",
  "body-lighting": "车身和灯具 · Body & lighting",
  interior: "内饰 · Interior",
  electronics: "电子产品 · Electronics",
};

interface ProductForm {
  name: LocalizedText;
  description: LocalizedText;
  category: MallCategory;
  partNumber: string;
  brand: string;
  fits: string;
  price: string;
  moq: string;
  hidden: boolean;
}

const productsConfig: ContentConfig<ProductForm> = {
  kind: "products",
  photoKey: "product",
  title: "商城",
  en: "Mall",
  add: "添加商品 · Add a product",
  intro: (
    <>
      网站的“商城”页面显示这些商品（充电桩、配件等），最新添加的在前。客户通过询价表单或 WhatsApp 询价。
      <br />
      <span className="text-steel-500">The website’s Mall page shows these products (chargers, parts…), newest first. Buyers ask for them by inquiry or WhatsApp.</span>
    </>
  ),
  sitePath: (id) => `/zh/mall/${id}`,
  photoHint: (
    <>
      照片按顺序显示，“封面”显示在第一张。白色背景的商品照片效果最好。可一次选择多张。
      <br />
      Photos show in this order, the cover first. Product photos on a white background look best. Select several at once.
    </>
  ),
  toForm: (item) => ({
    name: text(item, "name"),
    description: text(item, "description"),
    category: (item?.category as MallCategory) ?? "spare-parts",
    partNumber: str(item?.partNumber),
    brand: str(item?.brand),
    fits: str(item?.fits),
    price: str(item?.price),
    moq: str(item?.moq),
    hidden: Boolean(item?.hidden),
  }),
  toPayload: (f) => ({ ...f, price: num(f.price), moq: num(f.moq) }),
  row: (item) => ({
    title: textIn(item.name as LocalizedText, "zh") || item.id,
    details: `${item.id} · ${MALL_NAMES[item.category as MallCategory] ?? ""} · ${usd(item.price)}`,
  }),
  confirmDelete: "删除这个商品？· Delete this product?",
  Fields: ({ form, setForm }) => {
    const set = (key: keyof ProductForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
    return (
      <>
        <LocalizedField title="商品名称" en="Product name" required max={120} value={form.name} onChange={(name) => setForm((f) => ({ ...f, name }))} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="分类" en="Category" required>
            <select className={inputClass} value={form.category} onChange={set("category")}>
              {MALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>{MALL_NAMES[c]}</option>
              ))}
            </select>
          </Field>
          <Field label="单价（美元）" en="Unit price (USD)" hint="留空 = 价格面议 · Empty = price on request">
            <input type="number" min={0} step={1} className={inputClass} value={form.price} onChange={set("price")} />
          </Field>
          <Field label="起订量" en="Minimum order" hint="可选 · Optional">
            <input type="number" min={1} step={1} className={inputClass} value={form.moq} onChange={set("moq")} />
          </Field>
          <Field label="品牌" en="Brand" hint="可选 · Optional">
            <input className={inputClass} value={form.brand} onChange={set("brand")} maxLength={40} />
          </Field>
          <Field label="配件编号（原厂）" en="Part number (OE)" hint="可选 · Optional">
            <input className={inputClass} value={form.partNumber} onChange={set("partNumber")} maxLength={60} />
          </Field>
          <Field label="适用车型（英文）" en="Fits (in English)" hint="例如 BYD Han, BYD Seal · 可选 Optional">
            <input className={inputClass} value={form.fits} onChange={set("fits")} maxLength={200} />
          </Field>
        </div>
        <LocalizedField title="商品介绍" en="Description" max={5000} rows={6} value={form.description} onChange={(description) => setForm((f) => ({ ...f, description }))} hint="规格、功率、尺寸、包装等。段落之间空一行。· Specifications, power, size, packing… Leave an empty line between paragraphs." />
      </>
    );
  },
};

export const NewsPanel = ({ onSaved }: { onSaved: () => void }) => <ContentPanel config={newsConfig} onSaved={onSaved} />;
export const LotsPanel = ({ onSaved }: { onSaved: () => void }) => <ContentPanel config={lotsConfig} onSaved={onSaved} />;
export const MallPanel = ({ onSaved }: { onSaved: () => void }) => <ContentPanel config={productsConfig} onSaved={onSaved} />;
