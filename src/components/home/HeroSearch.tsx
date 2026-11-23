"use client";

import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId } from "react";
import { BODY_TYPES } from "@/types/vehicle";

interface Props {
  /** Brand and model names offered as suggestions while typing. */
  suggestions: string[];
  labels: { search: string; placeholder: string; button: string; type: string; anyType: string };
}

/**
 * Big catalog search. A plain GET form to /vehicles, so it works without
 * JavaScript; the datalist adds brand/model suggestions.
 */
export function HeroSearch({ suggestions, labels }: Props) {
  const locale = useLocale();
  const bt = useTranslations("bodyTypes");
  const listId = useId();
  const inputId = useId();
  const typeId = useId();
  return (
    <form
      action={`/${locale}/vehicles`}
      method="get"
      role="search"
      className="flex w-full flex-col gap-2 rounded-sm bg-white/[0.08] p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/15 backdrop-blur-xl sm:flex-row sm:items-center"
    >
      <label htmlFor={inputId} className="sr-only">{labels.search}</label>
      <div className="flex flex-1 items-center gap-3 rounded-xs bg-white px-4">
        <Search aria-hidden="true" className="size-5 shrink-0 text-steel-400" />
        <input
          id={inputId}
          name="q"
          type="search"
          list={listId}
          autoComplete="off"
          placeholder={labels.placeholder}
          className="h-14 w-full bg-transparent text-base text-ink-900 outline-none placeholder:text-steel-400"
        />
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </div>
      <label htmlFor={typeId} className="sr-only">{labels.type}</label>
      <select
        id={typeId}
        name="type"
        defaultValue=""
        className="h-14 rounded-xs bg-white px-4 text-sm text-ink-900 outline-none sm:w-48"
      >
        <option value="">{labels.anyType}</option>
        {BODY_TYPES.map((type) => (
          <option key={type} value={type}>
            {bt(type)}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="flex h-14 items-center justify-center gap-2 rounded-xs bg-signal-600 px-8 font-medium text-white transition-colors hover:bg-signal-700"
      >
        <Search aria-hidden="true" className="size-4 sm:hidden" />
        {labels.button}
      </button>
    </form>
  );
}
