/**
 * Generates the docs brand assets from src/assets/badge.png:
 *  - src/assets/logo.webp        (64x64, rounded, sidebar logo)
 *  - src/assets/banner-logo.png  (500x500, rounded, hero image)
 *  - public/favicon.svg          (128x128 embedded rounded badge)
 *  - public/banner.png           (1344x756 Open Graph image)
 *
 * Usage: node scripts/generate-assets.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const badgePath = path.join(root, 'src/assets/badge.png');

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

// Open Graph banner (1344x756)
const bannerBadge = (await roundedPng(360, 80)).toString('base64');
const W = 1344;
const H = 756;
const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070b16"/>
      <stop offset="55%" stop-color="#0d1226"/>
      <stop offset="100%" stop-color="#1c1033"/>
    </linearGradient>
    <radialGradient id="glowA" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#b5357a" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#b5357a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#6d28d9" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#6d28d9" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowC" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="title" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#edf1f5"/>
      <stop offset="38%" stop-color="#fb7185"/>
      <stop offset="72%" stop-color="#b5357a"/>
      <stop offset="100%" stop-color="#818cf8"/>
    </linearGradient>
    <linearGradient id="chip" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#b5357a" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#6d28d9" stop-opacity="0.22"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#818cf8" stroke-opacity="0.07" stroke-width="1"/>
    </pattern>
    <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="0.55"/>
    </filter>
    <filter id="textShadow" x="-20%" y="-40%" width="140%" height="180%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#b5357a" flood-opacity="0.35"/>
    </filter>
    <clipPath id="badgeClip"><rect x="92" y="198" width="360" height="360" rx="80" ry="80"/></clipPath>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#grid)"/>
  <circle cx="260" cy="360" r="430" fill="url(#glowA)"/>
  <circle cx="1120" cy="140" r="420" fill="url(#glowB)"/>
  <circle cx="1180" cy="660" r="320" fill="url(#glowC)"/>

  <!-- circuit accents -->
  <g fill="none" stroke="#818cf8" stroke-opacity="0.22" stroke-width="2">
    <path d="M 0 118 H 150 L 186 154 H 300"/>
    <path d="M 0 640 H 120 L 170 590 H 250"/>
    <path d="M 1344 110 H 1190 L 1150 150 H 1030"/>
    <path d="M 1344 660 H 1200 L 1160 620 H 1080"/>
    <path d="M 520 92 H 760 L 790 62 H 930"/>
  </g>
  <g fill="#22d3ee" fill-opacity="0.5">
    <circle cx="300" cy="154" r="4"/>
    <circle cx="250" cy="590" r="4"/>
    <circle cx="1030" cy="150" r="4"/>
    <circle cx="930" cy="62" r="4"/>
  </g>

  <!-- badge -->
  <image href="data:image/png;base64,${bannerBadge}" x="92" y="198" width="360" height="360" clip-path="url(#badgeClip)" filter="url(#shadow)"/>

  <!-- title + tagline -->
  <text x="510" y="342" font-family="Inter, 'DejaVu Sans', sans-serif" font-size="82" font-weight="800" fill="url(#title)" filter="url(#textShadow)">ngx-error-stack</text>
  <text x="514" y="404" font-family="Inter, 'DejaVu Sans', sans-serif" font-size="26" font-weight="700" fill="#e2e8f0" letter-spacing="2">ZERO-BOILERPLATE, ACCESSIBLE VALIDATION</text>
  <text x="514" y="442" font-family="Inter, 'DejaVu Sans', sans-serif" font-size="26" font-weight="700" fill="#e2e8f0" letter-spacing="2">ERRORS FOR ANGULAR SIGNAL FORMS</text>

  <!-- feature chips -->
  <g font-family="'JetBrains Mono', 'DejaVu Sans Mono', monospace" font-size="17" font-weight="700" fill="#f1f5f9">
    <rect x="514" y="492" width="168" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="598" y="518" text-anchor="middle">OPEN SOURCE</text>

    <rect x="696" y="492" width="150" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="771" y="518" text-anchor="middle">MIT LICENSE</text>

    <rect x="860" y="492" width="236" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="978" y="518" text-anchor="middle">ANGULAR 21.2+ / 22</text>

    <rect x="514" y="546" width="196" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="612" y="572" text-anchor="middle">SIGNAL FORMS</text>

    <rect x="724" y="546" width="170" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="809" y="572" text-anchor="middle">ZOD READY</text>

    <rect x="908" y="546" width="126" height="40" rx="20" fill="url(#chip)" stroke="#b5357a" stroke-opacity="0.55"/>
    <text x="971" y="572" text-anchor="middle">ZONELESS</text>
  </g>

  <text x="514" y="640" font-family="'JetBrains Mono', 'DejaVu Sans Mono', monospace" font-size="18" fill="#94a3b8">ng add ngx-error-stack</text>
  <text x="1250" y="700" text-anchor="end" font-family="Inter, 'DejaVu Sans', sans-serif" font-size="16" fill="#94a3b8">ngx-error-stack-docs.wanderlee.site</text>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(path.join(root, 'public/banner.png'));

console.log('Generated logo.webp, banner-logo.png, favicon.svg and public/banner.png');
