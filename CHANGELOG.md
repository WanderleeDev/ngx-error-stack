# Changelog

## 1.0.0 (2026-12-31)

### Features

* **lib:** zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms (`provideErrorStack`, `ngxErrorControl`, `ngxErrorForm`).
* **lib:** multi-error support (`errorDisplay: 'first' | 'all'`) with automatic container/per-error live regions.
* **lib:** custom error components with per-error (`NgxErrorComponentContract`) and batch (`NgxErrorComponentBatchContract`) contracts.
* **lib:** `visibleErrors()` error summary API, `submitAnnouncement`, `aria-required`, and radio/checkbox group ownership.
* **lib:** message catalog and i18n formatters, plus structural Standard Schema (Zod, Valibot, ...) support.
* **schematics:** `ng add ngx-error-stack` with `--project`, `showOn`, `errorDisplay`, `defaultErrorClass`, AST-based provider patching (including delegated providers) and AI agent `SKILL.md` generation.
* **docs:** official Astro/Starlight documentation site (English + Español) with Open Graph metadata.
