import { Mail, MapPin, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { NAV_ITEMS } from "./nav-items";
import { Wordmark } from "./Wordmark";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/10 bg-ink-950 text-white">
      <div className="container-site grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-4 lg:py-18">
        <div className="lg:col-span-2">
          <Link href="/" aria-label="GSAUTO"><Wordmark /></Link>
          <p className="mt-5 max-w-md text-sm leading-7 text-steel-300">{t("tagline")}</p>
        </div>
        <div>
          <p className="label-mono text-steel-400">{t("explore")}</p>
          <ul className="mt-5 space-y-3">
            {NAV_ITEMS.slice(0, 5).map((item) => (
              <li key={item.key}><Link href={item.href} className="text-sm text-steel-200 hover:text-white">{nav(item.key)}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="label-mono text-steel-400">{t("contact")}</p>
          <ul className="mt-5 space-y-4 text-sm text-steel-200">
            <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0" /><span>{company.address.street}, {company.address.district}, {company.address.city}</span></li>
            <li><a href={`tel:${company.contact.phone}`} className="flex gap-3 hover:text-white"><Phone className="size-4" />{company.contact.phoneDisplay}</a></li>
            <li><a href={`mailto:${company.contact.email}`} className="flex gap-3 hover:text-white"><Mail className="size-4" />{company.contact.email}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-4 py-5 text-xs text-steel-400 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("rights", { year, company: company.legalName })}</p>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">{t("privacy")}</Link>
            <Link href="/credits" className="hover:text-white">{t("imageCredits")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
