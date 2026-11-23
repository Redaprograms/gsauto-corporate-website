/**
 * Translation check. For every locale in src/i18n/locales.ts it verifies that:
 * - every English key exists, and no extra keys do;
 * - every message is valid ICU syntax (plural rules, placeholders);
 * - every message uses exactly the same {placeholders} as the English one.
 * It also reports how many messages are still identical to English.
 */
import fs from "node:fs";
import path from "node:path";
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import { defaultLocale, locales } from "../src/i18n/locales.ts";

const messagesDir = path.join(process.cwd(), "messages");
const errors: string[] = [];

type Flat = Map<string, string>;

function flatten(value: unknown, prefix = "", out: Flat = new Map()): Flat {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out);
  } else if (prefix) out.set(prefix, String(value));
  return out;
}

function load(locale: string): Flat | undefined {
  try {
    return flatten(JSON.parse(fs.readFileSync(path.join(messagesDir, `${locale}.json`), "utf8")));
  } catch (error) {
    errors.push(`${locale}.json: ${error}`);
    return undefined;
  }
}

function argumentNames(elements: MessageFormatElement[], out = new Set<string>()): Set<string> {
  for (const el of elements) {
    if (el.type === TYPE.argument || el.type === TYPE.number || el.type === TYPE.date || el.type === TYPE.time) out.add(el.value);
    if (el.type === TYPE.plural || el.type === TYPE.select) {
      out.add(el.value);
      for (const option of Object.values(el.options)) argumentNames(option.value, out);
    }
    if (el.type === TYPE.tag) argumentNames(el.children, out);
  }
  return out;
}

function args(locale: string, key: string, message: string): Set<string> | undefined {
  try {
    return argumentNames(parse(message, { ignoreTag: true }));
  } catch (error) {
    errors.push(`${locale}.json: ${key} is not valid ICU syntax (${(error as Error).message})`);
    return undefined;
  }
}

const source = load(defaultLocale);
if (source) {
  const sourceArgs = new Map([...source].map(([key, message]) => [key, args(defaultLocale, key, message)]));
  for (const locale of locales.filter((l) => l !== defaultLocale)) {
    const messages = load(locale);
    if (!messages) continue;
    let identical = 0;
    for (const [key, en] of source) {
      const message = messages.get(key);
      if (message === undefined) {
        errors.push(`${locale}.json: missing ${key}`);
        continue;
      }
      if (message === en) identical += 1;
      const expected = sourceArgs.get(key);
      const actual = args(locale, key, message);
      if (expected && actual) {
        const a = [...expected].sort().join(", ");
        const b = [...actual].sort().join(", ");
        if (a !== b) errors.push(`${locale}.json: ${key} uses {${b}} but English uses {${a}}`);
      }
    }
    for (const key of messages.keys()) if (!source.has(key)) errors.push(`${locale}.json: unexpected key ${key}`);
    console.log(`${locale}: ${messages.size} messages, ${identical} identical to English`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Translations OK");
