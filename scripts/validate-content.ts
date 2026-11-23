import fs from "node:fs";
import path from "node:path";
import { locales } from "../src/i18n/locales.ts";

const root = process.cwd();
const vehicleDir = path.join(root, "src", "data", "vehicles");
const errors: string[] = [];

try {
  const indexFile = path.join(vehicleDir, "index.ts");
  if (!fs.existsSync(indexFile)) errors.push("Missing src/data/vehicles/index.ts");
  for (const locale of locales) {
    const file = path.join(root, "messages", `${locale}.json`);
    if (!fs.existsSync(file)) errors.push(`Missing translation file: messages/${locale}.json`);
  }
} catch (error) {
  errors.push(String(error));
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Content structure OK");
