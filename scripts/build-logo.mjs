/**
 * Build the website's logo files from the company's logo photo.
 *
 *   node scripts/build-logo.mjs [assets/brand/gsauto-logo-original.jpg]
 *
 * The source is a photo of the round GS logo on a dark background. This
 * script cuts out the circle, flattens the colours to the brand blue and
 * white (removing JPEG noise) and writes:
 *
 *   public/images/site/logo-mark.png   transparent round logo, 512 px
 *   public/icon-192.png, icon-512.png  app icons (transparent)
 *   public/apple-touch-icon.png        180 px, on white (iOS needs opaque)
 *   public/favicon.ico                 16, 32 and 48 px
 *
 * Replace the whole set with exports of the vector logo when GSAUTO
 * supplies one.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const src = process.argv[2] ?? "assets/brand/gsauto-logo-original.jpg";
const BLUE = [31, 79, 133]; // #1F4F85, measured from the logo
const WHITE = [255, 255, 255];
const SIZE = 1024;

// 1. Find the circle: the bounding box of blue/white pixels.
const raw = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
let minX = Infinity, maxX = 0, minY = Infinity, maxY = 0;
for (let y = 0; y < raw.info.height; y++) {
  for (let x = 0; x < raw.info.width; x++) {
    const i = (y * raw.info.width + x) * 3;
    const [r, g, b] = [raw.data[i], raw.data[i + 1], raw.data[i + 2]];
    if ((b > r + 50 && b > 90) || (r > 220 && g > 220 && b > 220)) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
}
const side = Math.max(maxX - minX, maxY - minY) + 1;
const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;

// 2. Crop the circle into a square and scale it.
const square = await sharp(src)
  .removeAlpha()
  .extract({ left: Math.round(cx - side / 2), top: Math.round(cy - side / 2), width: side, height: side })
  .resize(SIZE, SIZE, { kernel: "lanczos3" })
  .raw()
  .toBuffer();

// 3. Flatten to blue/white (keeping anti-aliased edges) and mask the circle.
const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const lo = lum(BLUE), hi = lum(WHITE);
const out = Buffer.alloc(SIZE * SIZE * 4);
const radius = SIZE / 2 - 3; // a little inside, to drop the photo's dark rim
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 3, o = (y * SIZE + x) * 4;
    let t = (lum([square[i], square[i + 1], square[i + 2]]) - lo) / (hi - lo);
    t = Math.min(1, Math.max(0, (t - 0.18) / 0.64)); // clamp noise near both colours
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(BLUE[c] + (WHITE[c] - BLUE[c]) * t);
    const d = Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2);
    out[o + 3] = Math.round(255 * Math.min(1, Math.max(0, radius + 0.5 - d)));
  }
}
const master = sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png();
const masterPng = await master.toBuffer();

const png = (size) => sharp(masterPng).resize(size, size, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
fs.mkdirSync("public/images/site", { recursive: true });
fs.writeFileSync("public/images/site/logo-mark.png", await png(512));
fs.writeFileSync("public/icon-512.png", await png(512));
fs.writeFileSync("public/icon-192.png", await png(192));

// Apple touch icon: opaque, logo at 86% on white.
const inner = 156;
fs.writeFileSync(
  "public/apple-touch-icon.png",
  await sharp({ create: { width: 180, height: 180, channels: 4, background: "#ffffff" } })
    .composite([{ input: await png(inner), left: (180 - inner) / 2, top: (180 - inner) / 2 }])
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer(),
);

// favicon.ico with PNG-encoded 16/32/48 px images.
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(png));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, k) => {
  const e = 6 + 16 * k;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[k].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[k].length;
});
fs.writeFileSync("public/favicon.ico", Buffer.concat([header, ...images]));

console.log(`Logo circle found at ${Math.round(cx)},${Math.round(cy)} (${side}px). Wrote ${path.join("public", "images/site/logo-mark.png")}, icons and favicon.ico.`);
