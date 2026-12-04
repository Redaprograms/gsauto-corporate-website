"use client";

import { Save } from "lucide-react";
import { useState } from "react";
import type { CompanySettings } from "@/lib/company/settings";
import { SingleImage } from "./StoresPanel";
import { api, Button, Card, Field, inputClass, Loading, Notice, Section, useApi, type Message } from "./ui";

type Values = Omit<CompanySettings, "updatedAt">;
interface CompanyData {
  settings: CompanySettings | null;
  defaults: Values;
  photos: { name: string; v: number }[];
}
interface Form {
  whatsapp: string;
  phone: string;
  email: string;
  wechatId: string;
  monthlyExportVolume: string;
  parkingAreaSqm: string;
  plateServiceStations: string;
}

const QR_TEXT = {
  zh: "公司微信二维码",
  en: "Company WeChat QR code",
  hint: "显示在“联系我们”页面和网站右侧的微信按钮中（截图即可）。没有上传时使用原来的二维码。· Shown on the Contact page and behind the WeChat button (a screenshot is fine). Without one, the original QR code is used.",
  remove: "删除上传的二维码，恢复原来的？· Remove the uploaded QR code and go back to the original?",
};

/** What is shown now: the admin page's value, or the website's original one. */
function toForm(data: CompanyData): Form {
  const value = (key: keyof Values) => {
    const v = data.settings?.[key] ?? data.defaults[key];
    return v == null ? "" : String(v);
  };
  return {
    whatsapp: value("whatsapp"),
    phone: value("phone"),
    email: value("email"),
    wechatId: value("wechatId"),
    monthlyExportVolume: value("monthlyExportVolume"),
    parkingAreaSqm: value("parkingAreaSqm"),
    plateServiceStations: value("plateServiceStations"),
  };
}

const number = (v: string) => (v.trim() === "" ? null : Number(v.replace(/[,\s]/g, "")));

export function CompanyPanel({ onSaved }: { onSaved: () => void }) {
  const { data, error, reload } = useApi<CompanyData>("/api/admin/company");
  // Kept here: the form below starts afresh after each save.
  const [message, setMessage] = useState<Message>(null);
  if (error) return <Notice message={{ ok: false, text: error }} />;
  if (!data) return <Loading />;
  // A fresh form each time the saved details or the QR code change.
  return <CompanyForm key={`${data.settings?.updatedAt ?? ""}|${data.photos.map((p) => p.v).join()}`} data={data} reload={reload} onSaved={onSaved} message={message} setMessage={setMessage} />;
}

function CompanyForm({ data, reload, onSaved, message, setMessage }: { data: CompanyData; reload: () => Promise<void>; onSaved: () => void; message: Message; setMessage: (m: Message) => void }) {
  const [form, setForm] = useState<Form>(() => toForm(data));
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(data));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await api("/api/admin/company", {
        method: "PUT",
        json: {
          whatsapp: form.whatsapp,
          phone: form.phone,
          email: form.email,
          wechatId: form.wechatId,
          monthlyExportVolume: number(form.monthlyExportVolume),
          parkingAreaSqm: number(form.parkingAreaSqm),
          plateServiceStations: number(form.plateServiceStations),
        },
      });
      setMessage({ ok: true, text: "已保存，网站正在更新（约 2–4 分钟）· Saved: the website is updating (2–4 minutes)" });
      onSaved();
      await reload();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      <Card title="公司信息" en="Company details">
        <p className="rounded-xs bg-porcelain-100 p-3 text-xs leading-5 text-ink-700">
          网站顶部、底部、“联系我们”页面、车辆和商品页面的 WhatsApp 按钮都使用这里的联系方式（门店页面使用门店自己的联系方式）。清空一项 = 恢复网站原来的内容。
          <br />
          The header, footer, Contact page and the WhatsApp buttons on cars and products use these contacts (store pages use the store’s own). Emptying a field brings back the website’s original value.
        </p>
        <form onSubmit={save} className="mt-5 grid gap-6">
          <Section title="联系方式" en="Contacts">
            <Field label="WhatsApp" en="WhatsApp" hint="带国家代码，例如 +86 133 1889 4057 · With the country code">
              <input className={inputClass} value={form.whatsapp} onChange={set("whatsapp")} inputMode="tel" maxLength={30} placeholder={data.defaults.whatsapp ?? ""} />
            </Field>
            <Field label="电话" en="Phone" hint="例如 +86 190 6630 3536 · e.g. +86 190 6630 3536">
              <input className={inputClass} value={form.phone} onChange={set("phone")} inputMode="tel" maxLength={30} placeholder={data.defaults.phone ?? ""} />
            </Field>
            <Field label="邮箱" en="Email" hint="显示在网站上的邮箱。询价邮件的收件邮箱在服务器上设置。· Shown on the website. Where inquiry emails go is set on the server.">
              <input className={inputClass} type="email" value={form.email} onChange={set("email")} maxLength={120} placeholder={data.defaults.email ?? ""} />
            </Field>
            <Field label="微信号" en="WeChat ID">
              <input className={inputClass} value={form.wechatId} onChange={set("wechatId")} maxLength={40} placeholder={data.defaults.wechatId ?? ""} />
            </Field>
          </Section>

          <Section title="公司数据" en="Company figures">
            <Field label="每月出口量（辆）" en="Vehicles exported per month" hint="首页和“关于我们”显示为“1,000+” · Shown as “1,000+”">
              <input className={inputClass} value={form.monthlyExportVolume} onChange={set("monthlyExportVolume")} inputMode="numeric" maxLength={12} />
            </Field>
            <Field label="停车场面积（平方米）" en="Yard area (m²)">
              <input className={inputClass} value={form.parkingAreaSqm} onChange={set("parkingAreaSqm")} inputMode="numeric" maxLength={12} />
            </Field>
            <Field label="上牌服务站（个）" en="Plate service stations" hint="显示在“关于我们”页面 · On the About page">
              <input className={inputClass} value={form.plateServiceStations} onChange={set("plateServiceStations")} inputMode="numeric" maxLength={6} />
            </Field>
          </Section>

          <Notice message={message} />
          <div>
            <Button tone="primary" type="submit" disabled={busy || !dirty} className="min-w-36">
              <Save aria-hidden="true" className="size-4" /> {busy ? "保存中… · Saving…" : "保存 · Save"}
            </Button>
          </div>
        </form>
      </Card>

      <Card title="微信二维码" en="WeChat QR code">
        <SingleImage
          owner="company=gsauto"
          photos={data.photos}
          kind="wechat"
          text={QR_TEXT}
          onChanged={async () => {
            setMessage({ ok: true, text: "二维码已更新，网站正在更新 · QR code updated: the website is updating" });
            onSaved();
            await reload();
          }}
        />
      </Card>
    </div>
  );
}
