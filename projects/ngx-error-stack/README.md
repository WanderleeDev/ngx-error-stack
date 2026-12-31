<div align="center">

# 🛡️ ngx-error-stack

[![npm version](https://img.shields.io/npm/v/ngx-error-stack.svg?style=flat-square)](https://www.npmjs.com/package/ngx-error-stack) [![license](https://img.shields.io/npm/l/ngx-error-stack.svg?style=flat-square)](https://github.com/WanderleeDev/ngx-error-stack/blob/main/LICENSE) [![angular](https://img.shields.io/badge/angular-v21.2+-dd0031.svg?style=flat-square&logo=angular)](https://angular.dev/) [![signal forms](https://img.shields.io/badge/signal%20forms-native-a78bfa.svg?style=flat-square)](https://angular.dev/guide/forms/signals) [![zoneless](https://img.shields.io/badge/zoneless-ready-4ade80.svg?style=flat-square)](https://angular.dev/guide/zoneless) [![a11y](https://img.shields.io/badge/a11y-built--in-22d3ee.svg?style=flat-square)](https://ngx-error-stack-docs.wanderlee.site/guides/accessibility/) [![AI Skill](https://img.shields.io/badge/AI%20Skill-ready-6366f1.svg?style=flat-square)](https://ngx-error-stack-docs.wanderlee.site/guides/agent-integration/)

**Zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms — configured in one `ng add`.**

`ngx-error-stack` is the validation companion of the `ngx-*-stack` family. It is built exclusively on top of `@angular/forms/signals` for Angular 21.2+ and 22, works without Zone.js, ships no CSS, and takes care of the accessibility wiring (`role="alert"`, `aria-invalid`, `aria-describedby`, focus management) for you.

[📚 Documentation](https://ngx-error-stack-docs.wanderlee.site/) · [⭐ Star on GitHub](https://github.com/WanderleeDev/ngx-error-stack)

![ngx-error-stack banner](https://raw.githubusercontent.com/WanderleeDev/ngx-error-stack/refs/heads/main/projects/docs/public/banner.png)

</div>

---

## 💡 Why ngx-error-stack?

Wiring validation messages by hand looks simple until accessibility, multiple errors, and custom components enter production:

| Production concern | DIY validation wiring | `ngx-error-stack` |
| :--- | :--- | :--- |
| **ARIA wiring** | Manually toggle `aria-invalid` and `aria-describedby` per field | Automatic, preserving your existing tokens and bindings |
| **Live regions** | Hand-rolled `role="alert"` nodes with inconsistent ids | Deterministic ids, container or per-error announcements |
| **Multiple errors per field** | Custom list rendering and ordering logic | `errorDisplay: 'all'` preserving Signal Forms error order |
| **Custom error markup** | Rewrite timing, resolution, and cleanup logic | `NgxErrorComponentContract` / batch contract keep all behaviour |
| **Submit UX** | Manual submitted state, first-invalid focus, scroll | `ngxErrorForm` handles submit tracking, focus, and announcements |
| **Radios & checkboxes** | Group ARIA is easy to get wrong | Group ownership via `fieldset` / `radiogroup` / `group` |
| **Error summary** | Duplicate error state to render a list | `ngxErrorForm.visibleErrors()` exposes every visible error |

**100% headless:** no CSS, no components, no DOM wrappers are imposed — style your fields with Tailwind CSS, Angular Material, or plain CSS.

> **Lightweight by design**
>
> The npm package also ships the `ng-add` and `skill` schematics, so its download and unpacked size look larger than the runtime. None of that tooling reaches your app: the library is fully tree-shakeable and has **zero third-party runtime dependencies** (only `tslib`). `@angular-devkit/schematics` and `@schematics/angular` are used exclusively by `ng add` and are never imported by your application bundle.

---

## 🚀 Features

- **⚡ Single Command Setup:** Fully configured via standard `ng add ngx-error-stack`.
- **🧱 Signal Forms Native:** Built only for `@angular/forms/signals` (Angular 21.2+ / 22); no `NgModule`, no legacy forms.
- **♿ Accessible by Default:** `role="alert"` live regions, `aria-invalid`, `aria-describedby`, `aria-required`, focus on the first invalid control, and submit announcements.
- **🧾 Multi-Error Support:** Show the first error per field or all of them with `errorDisplay: 'all'`, preserving validator or Standard Schema issue order.
- **📣 Smart Live Regions:** Automatic `role="alert"` container when showing all errors (`errorDisplay: 'all'`), single alert node with `'first'`.
- **🎨 Custom Error Components:** Per-error or batch (one instance receiving all messages) with the same timing, resolution, and ARIA behaviour.
- **📋 Bring Your Own Summary:** `visibleErrors()` exposes every visible error (`errorId`, `controlId`, `kind`, `message`, `label`, `focus()`).
- **🌍 i18n Friendly:** Works with `@angular/localize`, Transloco, ngx-translate, or any reactive translator through message formatters.
- **🔌 Standard Schema Ready:** Structural support for Zod, Valibot, and any `validateStandardSchema()` validator.
- **🤖 AI Code Assistants Integration:** Work with AI coding assistants using the generated `SKILL.md` standard.

---

## 📦 Installation

### Angular CLI

```bash
ng add ngx-error-stack
```

The schematic asks for the target project and three options (or pass them as flags):

| Option              | Values                                                         | Default             | Description                                             |
| ------------------- | -------------------------------------------------------------- | ------------------- | ------------------------------------------------------- |
| `project`           | project name from `angular.json`                               | Angular CLI project | Application to configure.                               |
| `showOn`            | `touched`, `dirty`, `touched-or-submit`, `submit`, `immediate` | `touched-or-submit` | When validation errors become visible.                  |
| `errorDisplay`      | `first`, `all`                                                 | `first`             | Show only the first error per field or every error.     |
| `defaultErrorClass` | `string` (space-separated classes)                             | `ngx-error-message` | CSS class(es) applied to the auto-injected error nodes. |
| `skill`             | boolean                                                        | `true`              | Generate the AI agent skill (`SKILL.md` + references).  |

> CLI flags use dash-case: `--show-on`, `--error-display`, `--default-error-class`, `--skill=false`. The Angular CLI rejects camelCase forms like `--showOn`.

It adds (or updates) `provideErrorStack(...)` in the selected project's `app.config.ts` — using AST patching that follows delegated providers (`providers: appProviders` imported from another file) — adds an `ngx-error-stack:skill` npm script, and generates `.agents/skills/ngx-error-stack/` for AI agents (`--skill`/`--no-skill`, enabled by default). Requires Angular 21.2+.

> `provideErrorStack()` returns `EnvironmentProviders`: register it in `app.config.ts` (or route-level `providers`), not in a standalone component's `providers`. Also make sure your component imports **both** `NgxErrorFormDirective` and `NgxErrorControlDirective` — forgetting the form directive leaves `ngxErrorForm` as a dead attribute with no warning.

Regenerate the skill at any time without re-running `ng add`:

```bash
ng generate ngx-error-stack:skill --project app
# or
npm run ngx-error-stack:skill
```

```bash
ng add ngx-error-stack --project app --showOn=submit --errorDisplay=all --defaultErrorClass="text-sm text-red-600"
```

### Nx monorepo

```bash
nx add ngx-error-stack
nx g ngx-error-stack:ng-add --project <app-name>
```

### Bun

```bash
bun add ngx-error-stack
ng generate ngx-error-stack:ng-add
```

---

## 🛠️ Quick Start

### 1. Register the provider

`ng add` configures this for you. Manual setup in `app.config.ts`:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig: ApplicationConfig = {
  providers: [
    provideErrorStack({
      showOn: 'touched-or-submit',
      // Optional: override only the keys you need; the rest use the default catalog.
      messages: {
        taken: ({ value }) => `${value} is already taken`,
      },
    }),
  ],
};
```

`provideErrorStack()` has a sensible default configuration even if you do not call it, but registering it is recommended so messages are centralized. See [Configuration](https://ngx-error-stack-docs.wanderlee.site/guides/configuration/) for all options.

### 2. Create the Signal Form

```typescript
import { Component, signal } from '@angular/core';
import { FormField, FormRoot, email, form, minLength, required } from '@angular/forms/signals';
import { NgxErrorControlDirective, NgxErrorFormDirective } from 'ngx-error-stack';

@Component({
  selector: 'app-login',
  imports: [FormRoot, FormField, NgxErrorFormDirective, NgxErrorControlDirective],
  template: `
    <form [formRoot]="loginForm" ngxErrorForm #errForm="ngxErrorForm">
      <label for="email">Email</label>
      <input id="email" type="email" [formField]="loginForm.email" ngxErrorControl />

      <label for="password">Password</label>
      <input id="password" type="password" [formField]="loginForm.password" ngxErrorControl />

      <button type="submit">Sign in</button>
    </form>
  `,
})
export class LoginComponent {
  readonly model = signal({ email: '', password: '' });
  readonly loginForm = form(
    this.model,
    (path) => {
      required(path.email);
      email(path.email);
      required(path.password);
      minLength(path.password, 8);
    },
    { submission: { action: async () => undefined } },
  );
}
```

### 3. Add the error directive

```html
<input [formField]="loginForm.email" ngxErrorControl />
```

It reads the field from `[formField]`, injects one `<span role="alert">` per visible error right after the input, applies `defaultErrorClass`, and toggles `aria-invalid` and `aria-describedby` (preserving any static or dynamically bound tokens you already had).

| Directive | Key API |
| :--- | :--- |
| **`ngxErrorForm`** | `submitted`, `visibleErrors()`, `hasErrors()`, `preventDefault`, `resetSubmission()` |
| **`ngxErrorControl`** | Auto-injected error node(s), ARIA wiring, group ownership, explicit `[ngxErrorControl]="field"` binding |

> **Tip:** You can bind the field explicitly when there is no `[formField]` on the element: `<input [ngxErrorControl]="loginForm.email" [submitted]="errForm.submitted()" />`. It also works on custom control wrappers.

---

## 🧾 Multiple Errors & Live Regions

By default each field renders only its first error. Set `errorDisplay: 'all'` to render every error for a field:

```typescript
provideErrorStack({
  errorDisplay: 'all', // 'first' (default) | 'all'
});
```

- With `errorDisplay: 'all'`, `ngxErrorControl` renders messages inside a **single container live region**: one `<span role="alert" id="ngx-error-N">` holding one child `<span>` per message, so screen readers announce them as one block. With `'first'`, the single visible error is its own `role="alert"` node.
- Errors keep the order returned by Signal Forms (`errors()`): validator registration order for native validators, or the schema's issue order for `validateStandardSchema()`.

### 📋 Error summary with `visibleErrors()`

The library intentionally does not ship a summary component. Instead, `ngxErrorForm` exposes a signal with every currently visible error:

```html
<form [formRoot]="signupForm" ngxErrorForm #errForm="ngxErrorForm">
  ...
</form>

@if (errForm.hasErrors()) {
  <ul aria-label="Form errors">
    @for (error of errForm.visibleErrors(); track error.errorId) {
      <li>
        <button type="button" (click)="error.focus()">
          {{ error.label ? error.label + ': ' : '' }}{{ error.message }}
        </button>
      </li>
    }
  </ul>
}
```

Each `ErrorSummaryItem` exposes `errorId`, `controlId`, `kind`, `message`, `label`, and `focus()`. Items are returned in DOM order and preserve the error order returned by Signal Forms for each field.

---

## 🎨 Custom Error Component

Replace the built-in `<span role="alert">` with your own component without losing any library behaviour (`showOn`, message resolution, ARIA on the control, focus management, and cleanup).

**1. Implement `NgxErrorComponentContract` (one instance per error):**

```typescript
import { Component, input } from '@angular/core';
import { NgxErrorComponentContract } from 'ngx-error-stack';

@Component({
  selector: 'app-bubble-error',
  template: `<p class="bubble" [id]="errorId()" role="alert">{{ message() }}</p>`,
})
export class BubbleErrorComponent implements NgxErrorComponentContract {
  readonly message = input.required<string>();
  readonly errorId = input.required<string>();
}
```

**2. Register it in `provideErrorStack()`:**

```typescript
provideErrorStack({
  showOn: 'touched-or-submit',
  errorComponent: BubbleErrorComponent,
});
```

**3. Keep using `[ngxErrorControl]` as usual.**

> **Accessibility is your responsibility in custom components:** your template must render `[id]="errorId()"` and `role="alert"` so `aria-describedby` resolves and assistive technologies announce the error. Both contracts document this requirement in their JSDoc.

### Batch mode: one component for all errors

Implement `NgxErrorComponentBatchContract` instead — declare a `messages` input and the library switches to batch mode automatically (the custom-component counterpart of the built-in container used with `errorDisplay: 'all'`):

```typescript
import { Component, input } from '@angular/core';
import { NgxErrorComponentBatchContract } from 'ngx-error-stack';

@Component({
  selector: 'app-error-list',
  template: `
    <ul class="error-list" [id]="errorId()" role="alert">
      @for (message of messages(); track $index) {
        <li [id]="errorIds()[$index]">{{ message }}</li>
      }
    </ul>
  `,
})
export class ErrorListComponent implements NgxErrorComponentBatchContract {
  readonly errorId = input.required<string>();
  readonly errorIds = input.required<readonly string[]>();
  readonly messages = input.required<readonly string[]>();
}
```

One instance is rendered no matter how many errors are visible; `errorId()` is the container id, and `errorIds()` holds one unique id per message (`ngx-error-7-1`, `ngx-error-7-2`, ...). The mode is detected from the component (a `messages` input means batch); no configuration is needed.

---

## ♿ Accessibility

- Error nodes use `role="alert"` (assertive live region); with `errorDisplay: 'all'` messages are wrapped in a single container, and with `'first'` the single visible error is its own alert node.
- Fields with a `required` validator get `aria-required="true"` while required (restored or removed only when the library owns it).
- **Group controls (radios / checkboxes):** when native radio/checkbox controls carrying `ngxErrorControl` live inside a `<fieldset>`, `[role="radiogroup"]`, or `[role="group"]`, the group owns `aria-invalid`, `aria-describedby`, and the error node. `<legend>` is used as the label in `visibleErrors()`, and submit focuses the first focusable control inside the group.
- `ngxErrorControl` sets `aria-invalid="true"` and adds its error node id(s) to `aria-describedby` while errors are visible, then removes only its own ids — existing tokens and dynamic bindings are preserved.
- `ngxErrorForm` prevents native page reloads, focuses and scrolls to the first invalid control on submit, and clears the submitted state on native `reset` (use `resetSubmission()` for programmatic resets). Scrolling uses `behavior: 'auto'`, so animation and `prefers-reduced-motion` are decided by your CSS `scroll-behavior`.
- On submit, `ngxErrorForm` announces the number of visible errors through a hidden polite live region (`role="status"`). Customize with `submitAnnouncement: (count) => '...'` or disable with `submitAnnouncement: false`.

---

## 🔌 Standard Schema (Zod, Valibot, ...)

```typescript
import { z } from 'zod';
import { form, validateStandardSchema } from '@angular/forms/signals';

const signupSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters').regex(/\d/, 'Include a number'),
});

readonly signupForm = form(this.model, (path) => {
  validateStandardSchema(path, signupSchema);
});
```

Zod issues arrive with `kind: 'standardSchema'` and each issue becomes an error on its field; use `errorDisplay: 'all'` to display all of them. The library does not depend on Zod or Standard Schema — it only reads the error object structurally.

---

## ⚙️ Configuration

```typescript
export interface ErrorStackConfig {
  showOn?: ErrorDisplayStrategy; // default: 'touched-or-submit'
  focusFirstInvalidOnSubmit?: boolean; // default: true
  defaultErrorClass?: string; // default: 'ngx-error-message' (auto-injected nodes only)
  messages?: Record<string, (params) => string>; // merged over NGX_DEFAULT_ERROR_MESSAGES
  errorDisplay?: 'first' | 'all'; // default: 'first'
  errorComponent?: NgxErrorComponentType | null; // custom error component
  submitAnnouncement?: boolean | ((errorCount: number) => string); // default: true
}
```

| Strategy | Error is visible when… |
| :--- | :--- |
| `immediate` | the field is invalid. |
| `touched` | the field is invalid and touched. |
| `dirty` | the field is invalid and dirty. |
| `submit` | the field is invalid and the form was submitted. |
| `touched-or-submit` | the field is invalid and (touched or the form was submitted). **Default.** |

Message resolution order: Standard Schema formatter → explicit schema `message` → global catalog (merged over `NGX_DEFAULT_ERROR_MESSAGES`) → safe fallback.

---

## 📚 Documentation

- **[Quick Start](https://ngx-error-stack-docs.wanderlee.site/guides/quick-start/)** — get a form running in minutes.
- **[Getting Started](https://ngx-error-stack-docs.wanderlee.site/guides/getting-started/)** — installation and schematic details.
- **[Configuration](https://ngx-error-stack-docs.wanderlee.site/guides/configuration/)** — all options and display strategies.
- **[Messages & i18n](https://ngx-error-stack-docs.wanderlee.site/guides/messages-i18n/)** — catalogs, formatters, `@angular/localize`, Transloco.
- **[Multi-error & Live Regions](https://ngx-error-stack-docs.wanderlee.site/guides/multi-error/)** — `errorDisplay` and how errors are announced.
- **[Custom Error Component](https://ngx-error-stack-docs.wanderlee.site/guides/custom-error-component/)** — per-error and batch contracts.
- **[Accessibility](https://ngx-error-stack-docs.wanderlee.site/guides/accessibility/)** — ARIA wiring, groups, announcements.
- **[Zod & Standard Schema](https://ngx-error-stack-docs.wanderlee.site/guides/standard-schema/)** — structural schema support.
- **[Error Summary](https://ngx-error-stack-docs.wanderlee.site/guides/error-summary/)** — consuming `visibleErrors()`.
- **[Testing](https://ngx-error-stack-docs.wanderlee.site/guides/testing/)** — testing strategies for the library.
- **[AI Agent Integration](https://ngx-error-stack-docs.wanderlee.site/guides/agent-integration/)** — generated `SKILL.md` for coding assistants.
- **[API Reference](https://ngx-error-stack-docs.wanderlee.site/reference/api/)** — directives, tokens, services, and types.
- **[Common Errors](https://ngx-error-stack-docs.wanderlee.site/reference/errors/)** — troubleshooting.

---

## 🤝 Support

If `ngx-error-stack` saves you time, consider giving the repository a **star on GitHub** — it helps other Angular developers discover the project.

- [Star the repo](https://github.com/WanderleeDev/ngx-error-stack)
- [Report a bug or request a feature](https://github.com/WanderleeDev/ngx-error-stack/issues)
- [Explore the docs](https://ngx-error-stack-docs.wanderlee.site/)

## 📄 License

MIT © [WanderleeDev](https://github.com/WanderleeDev)
