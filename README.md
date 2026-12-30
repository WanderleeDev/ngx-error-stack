# ngx-error-stack workspace

Angular CLI workspace for the [`ngx-error-stack`](./projects/ngx-error-stack/README.md) library: a zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms (Angular 21.2+).

```text
projects/ngx-error-stack/
├── core/                    # ngx-error-stack/core — framework-agnostic engine
├── schematics/              # ng-add schematic (configures app.config.ts + generates SKILL.md)
├── src/lib/
│   └── directives/          # ngxErrorControl (Signal Forms)
└── package.json
projects/demo/               # Interactive demo + documentation site for the library
tools/                       # copies schematic assets into dist, runs schematic tests
```

## Commands

```bash
npm install
npm start             # build the library and serve the demo/docs app
npm run build:demo    # build library + schematics + demo app
npm test              # library unit tests (Vitest)
npm run test:demo     # demo app tests (Vitest)
npm run test:schematics # ng-add schematic tests (node:test)
npm run test:all      # all of the above
npm run build         # library + schematics into dist/ngx-error-stack
npm run pack          # build and create the npm tarball
```

## Demo & docs

The demo application lives in `projects/demo`. It documents the API and includes a live **Signal Forms** playground. You can switch the `showOn` strategy, `errorDisplay` (`first`/`all`) and validation mode (native Signal Forms validators or Zod via `validateStandardSchema`) while watching ARIA attributes, focus management and the resolved messages update in real time. It also shows default messages merged with custom overrides.

See the [library README](./projects/ngx-error-stack/README.md) for usage and API documentation.
