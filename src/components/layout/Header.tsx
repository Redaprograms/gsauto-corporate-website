import { Mail, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { ButtonLink } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { company } from "@/content/company";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/lib/whatsapp";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { NAV_ITEMS } from "./nav-items";
import { NavLink } from "./NavLink";
import { SavedLink } from "./SavedLink";
import { Wordmark } from "./Wordmark";

export async function Header() {
  const t = await getTranslations("nav");
  const tb = await getTranslations("topbar");
  const { contact } = company;

  return (
    <header className="sticky top-0 z-50 bg-ink-900/95 text-white backdrop-blur-md supports-[backdrop-filter]:bg-ink-900/85 print:hidden">
      {/* Utility bar */}
      <div className="hidden border-b border-white/[0.07] lg:block">
        <div className="container-site flex h-9 items-center justify-between text-[0.8125rem] text-steel-300">
          <p className="label-mono">{tb("hours")}</p>
          <div className="flex items-center gap-7">
            <a
              href={whatsappLink(contact.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 transition-colors hover:text-white"
            >
              <WhatsAppIcon className="size-3.5" />
              <span className="sr-only">{tb("whatsapp")}: </span>
              <span dir="ltr">{contact.whatsappDisplay}</span>
            </a>
            <a href={`tel:${contact.phone}`} className="flex items-center gap-2 transition-colors hover:text-white">
              <Phone aria-hidden="true" className="size-3.5" />
              <span className="sr-only">{tb("phone")}: </span>
              <span dir="ltr">{contact.phoneDisplay}</span>
            </a>
            <a href={`mailto:${contact.email}`} className="flex items-center gap-2 transition-colors hover:text-white">
              <Mail aria-hidden="true" className="size-3.5" />
              <span className="sr-only">{tb("email")}: </span>
              {contact.email}
            </a>
            <span aria-hidden="true" className="h-4 w-px bg-white/15" />
            <LanguageSwitcher />
            <span aria-hidden="true" className="h-4 w-px bg-white/15" />
            <CurrencySwitcher />
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-site flex h-16 items-center justify-between gap-8 lg:h-[4.5rem]">
        <Link href="/" aria-label={`GSAUTO — ${t("home")}`} className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label={t("primary")} className="hidden xl:block">
          <ul className="flex items-center gap-5 2xl:gap-9">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <NavLink href={item.href}>{t(item.key)}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-4">
          <SavedLink />
          <ButtonLink href="/contact" size="sm" className="whitespace-nowrap max-sm:hidden">
            {t("requestQuote")}
          </ButtonLink>
          <div className="xl:hidden">
            <MobileMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
