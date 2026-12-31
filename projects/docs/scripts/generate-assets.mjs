/**
 * Generates the docs brand assets:
 *  - src/assets/logo.webp        (64x64, rounded, sidebar logo) from src/assets/badge.png
 *  - src/assets/banner-logo.png  (500x500, rounded, hero image) from src/assets/badge.png
 *  - public/favicon.svg          (128x128 embedded rounded badge) from src/assets/badge.png
 *  - public/banner.png           (1344x756 Open Graph image) from src/assets/banner-source.jpg
 *
 * Usage: node scripts/generate-assets.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const badgePath = path.join(root, 'src/assets/badge.png');
const bannerSourcePath = path.join(root, 'src/assets/banner-source.jpg');

const badgeBuffer = await readFile(badgePath);

async function roundedPng(size, radius) {
  const resized = await sharp(badgeBuffer).resize(size, size, { fit: 'cover' }).png().toBuffer();
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`,
  );
  return sharp(resized).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

// Sidebar logo (64x64 webp)
const logoPng = await roundedPng(64, 14);
await sharp(logoPng).webp({ quality: 92 }).toFile(path.join(root, 'src/assets/logo.webp'));

// Hero image (500x500 png)
const heroPng = await roundedPng(500, 110);
await sharp(heroPng).png().toFile(path.join(root, 'src/assets/banner-logo.png'));

// Favicon (svg with embedded 128x128 rounded badge)
const faviconPng = await roundedPng(128, 28);
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${faviconPng.toString('base64')}"/></svg>`;
await writeFile(path.join(root, 'public/favicon.svg'), faviconSvg);

// Open Graph banner (1344x756 png) from the official banner artwork
await sharp(bannerSourcePath)
  .resize(1344, 756, { fit: 'cover' })
  .png({ compressionLevel: 9, palette: true, quality: 95 })
  .toFile(path.join(root, 'public/banner.png'));

console.log('Generated logo.webp, banner-logo.png, favicon.svg and public/banner.png');
