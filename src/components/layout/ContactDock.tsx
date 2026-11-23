"use client";

import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { company } from "@/content/company";
import { whatsappLink } from "@/lib/whatsapp";

export function ContactDock() {
  const t = useTranslations("common");
  return (
    <a
      href={whatsappLink(company.contact.whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 end-5 z-40 flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift hover:scale-105"
      aria-label={t("chatOnWhatsapp")}
    >
      <MessageCircle className="size-5" aria-hidden="true" />
    </a>
  );
}
