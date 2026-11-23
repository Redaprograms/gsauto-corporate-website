import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dataDir = path.join(root, "src", "data", "vehicles");
fs.mkdirSync(dataDir, { recursive: true });
const indexFile = path.join(dataDir, "index.ts");
if (!fs.existsSync(indexFile)) {
  fs.writeFileSync(indexFile, 'import type { Vehicle } from "@/types/vehicle";\n\nexport const vehicles: Vehicle[] = [];\n');
}
console.log("Vehicle index OK");
