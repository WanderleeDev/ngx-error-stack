# ngx-error-stack workspace

Angular CLI workspace for the [`ngx-error-stack`](./projects/ngx-error-stack/README.md) library: a zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms (Angular 21.2+).

```text
projects/ngx-error-stack/
├── core/                    # ngx-error-stack/core — framework-agnostic engine
├── schematics/              # ng-add schematic (configures app.config.ts + generates SKILL.md)
├── src/lib/
│   └── directives/          # ngxErrorControl (Signal Forms)
└── package.json
projects/demo/               # Interactive demo app for the library
projects/docs/               # Official documentation site (Astro 7 + Starlight)
tools/                       # copies schematic assets into dist, runs schematic tests
```

## Commands

```bash
npm install
npm start             # build the library and serve the demo app
npm run build:demo    # build library + schematics + demo app
npm test              # library unit tests (Vitest)
npm run test:demo     # demo app tests (Vitest)
npm run test:schematics # ng-add schematic tests (node:test)
npm run test:all      # all of the above
npm run build         # library + schematics into dist/ngx-error-stack
npm run pack          # build and create the npm tarball
npm run docs:install  # install documentation dependencies (projects/docs)
npm run docs:dev      # serve the official docs locally
npm run docs:build    # build the docs site into projects/docs/dist
npm run docs:preview  # preview the production docs build
```

## Demo & docs

- **Official docs:** https://ngx-error-stack-docs.wanderlee.site/ — built with Astro 7 + Starlight (English + Español), source in `projects/docs`.
- **Live demo:** https://ngx-error-stack-dev.wanderlee.site/ — source in `projects/demo`. It documents the API and includes a live **Signal Forms** playground: `showOn`, `errorDisplay` (`first`/`all`), validation mode (native or Zod), `errorLiveRegion`, custom batch error component, radio groups, and a live `visibleErrors()` summary.

See the [library README](./projects/ngx-error-stack/README.md) for usage and API documentation, or the [docs site](https://ngx-error-stack-docs.wanderlee.site/) for the full guides and API reference.
