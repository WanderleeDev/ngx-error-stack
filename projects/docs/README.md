# ngx-error-stack Docs

Official documentation site for **ngx-error-stack**, built with **Astro 7 + Starlight** (theme-next) and Tailwind CSS v4.

Live site: https://ngx-error-stack-docs.wanderlee.site/

## Development

Run commands from the repository root:

```bash
npm run docs:install   # install docs dependencies (projects/docs)
npm run docs:dev       # local dev server
npm run docs:build     # production build -> projects/docs/dist
npm run docs:preview   # preview production build
```

Or from `projects/docs` directly:

```bash
npm install
npm run dev
npm run build
```

## Structure

```text
projects/docs/
├── public/                     # static assets (OG banner, favicon)
├── scripts/
│   └── generate-assets.mjs     # generates logo, hero and OG banner from badge.png
├── src/
│   ├── assets/                 # badge, logo and content images
│   ├── components/             # Starlight overrides (banner, social icons)
│   ├── content/docs/           # English content (Starlight docs collection)
│   │   └── es/                 # Spanish translations
│   └── styles/global.css       # custom theme styles
├── astro.config.mjs
└── package.json
```

Content lives in `src/content/docs/` and translations in `src/content/docs/es/`.

## Brand assets

`src/assets/badge.png` is the source emblem and `src/assets/banner-source.jpg` is the official banner artwork. To regenerate the derived assets (`logo.webp`, `banner-logo.png`, `public/favicon.svg`, `public/banner.png`):

```bash
node scripts/generate-assets.mjs
```

## Open Graph

The OG/Twitter meta tags are defined in `astro.config.mjs` and point to `https://ngx-error-stack-docs.wanderlee.site/banner.png` (1344×756).
