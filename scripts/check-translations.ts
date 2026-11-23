import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const messagesDir = path.join(root, "messages");
const files = ["en.json", "zh.json", "fr.json", "ar.json"];
const parsed: Record<string, unknown> = {};
const errors: string[] = [];

for (const file of files) {
  try {
    parsed[file] = JSON.parse(fs.readFileSync(path.join(messagesDir, file), "utf8"));
  } catch (error) {
    errors.push(`${file}: ${error}`);
  }
}

function collect(value: unknown, prefix = "", out = new Set<string>()): Set<string> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) collect(child, prefix ? `${prefix}.${key}` : key, out);
  } else if (prefix) out.add(prefix);
  return out;
}

const enKeys = collect(parsed["en.json"]);
for (const file of files.slice(1)) {
  const keys = collect(parsed[file]);
  for (const key of enKeys) if (!keys.has(key)) errors.push(`${file}: missing ${key}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Translation key coverage OK");
