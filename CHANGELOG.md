# Changelog

# [1.2.0](https://github.com/WanderleeDev/ngx-error-stack/compare/v1.1.0...v1.2.0) (2026-12-31)

# [1.1.0](https://github.com/WanderleeDev/ngx-error-stack/compare/v1.0.0...v1.1.0) (2026-12-31)


### Bug Fixes

* degrade gracefully on contract violations and unset formField input ([3ab81b9](https://github.com/WanderleeDev/ngx-error-stack/commit/3ab81b9cc2fda26471e21e62664bb15892b0ca84))


### Features

* **schematics:** opt-in AI skill with standalone generator ([a5b7460](https://github.com/WanderleeDev/ngx-error-stack/commit/a5b746003d770bac293b148cf605efb77ab09b52))

## 1.0.0 (2026-12-31)

### Features

* **lib:** zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms (`provideErrorStack`, `ngxErrorControl`, `ngxErrorForm`).
* **lib:** multi-error support (`errorDisplay: 'first' | 'all'`) with automatic container/per-error live regions.
* **lib:** custom error components with per-error (`NgxErrorComponentContract`) and batch (`NgxErrorComponentBatchContract`) contracts.
* **lib:** `visibleErrors()` error summary API, `submitAnnouncement`, `aria-required`, and radio/checkbox group ownership.
* **lib:** message catalog and i18n formatters, plus structural Standard Schema (Zod, Valibot, ...) support.
* **schematics:** `ng add ngx-error-stack` with `--project`, `showOn`, `errorDisplay`, `defaultErrorClass`, AST-based provider patching (including delegated providers) and AI agent `SKILL.md` generation.
* **docs:** official Astro/Starlight documentation site (English + Español) with Open Graph metadata.
