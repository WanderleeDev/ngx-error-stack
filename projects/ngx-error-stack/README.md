# ngx-error-stack

**Zero-boilerplate, accessible, signal-first validation error engine for Angular Signal Forms — configured in one `ng add` command.**

`ngx-error-stack` is the validation companion of the `ngx-*-stack` family. It is built exclusively on top of `@angular/forms/signals` for Angular 21.2+ and 22, works without Zone.js, ships no CSS, and takes care of the accessibility wiring (`aria-invalid`, `aria-describedby`, focus management) for you.

## Features

- **Signal-first & zoneless native:** built only for Signal Forms (`@angular/forms/signals`); no `NgModule` and no legacy forms.
- **Headless & Tailwind-ready:** you own the DOM and the classes; nothing is imposed.
- **Accessible by default:** `role="alert"`, `aria-invalid`, `aria-describedby`, and focus on the first invalid control on submit.
- **Message resolution in three levels:** explicit schema `message` → global catalog → safe fallback.
- **Default catalog + custom overrides:** a default catalog is included; any `messages` you configure are merged over it automatically, so you only override the keys you need.
- **Multi-error:** show only the first error per field (default) or all of them with `errorDisplay: 'all'`, preserving the error order returned by Signal Forms (validator registration order, or the schema's issue order for Zod/Standard Schema).
- **Bring your own summary:** `ngxErrorForm.visibleErrors()` exposes every visible error (`errorId`, `controlId`, `kind`, `message`, `label`, `focus()`) so you can render your own summary; the library stays headless.
- **Zero-HTML directive:** `[ngxErrorControl]` injects the error node(s) and wires ARIA automatically; custom markup is handled through `errorComponent`.
- **Custom error component:** register your own component with `provideErrorStack({ errorComponent })` and keep the same timing, message resolution, ARIA and focus behaviour.
- **i18n-friendly:** integrate `@angular/localize` (compile-time) or runtime libraries (Transloco, ngx-translate) through the `messages` formatters; see [Internationalization](#internationalization-i18n).
- **Automated CLI:** `ng add ngx-error-stack` configures `app.config.ts` and generates `.agents/skills/ngx-error-stack/SKILL.md` for AI coding agents (Cursor, Claude Code, Windsurf, Gemini CLI, ...).

## Entry points

| Entry point            | Contents                                                                                                         | Angular version |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------- |
| `ngx-error-stack`      | Signal Forms directive/component + shared configuration, resolver, form directive and ARIA controller           | 21.2+ / 22.x    |
| `ngx-error-stack/core` | Framework-agnostic pieces (`provideErrorStack`, `ErrorResolverService`, `ngxErrorForm`, `NgxErrorDomController`) | 21.2+ / 22.x    |

The primary entry point re-exports `ngx-error-stack/core`, so applications import everything from `ngx-error-stack`.

## Compatibility

| Angular | Supported | Notes                                                                  |
| ------- | --------- | ---------------------------------------------------------------------- |
| 21.2.x  | Yes       | Signal Forms is experimental; `[formRoot]` and `submission` available  |
| 22.x    | Yes       | Signal Forms is stable                                                 |
| ≤ 21.1  | No        | Signal Forms is not available (or lacks `FormRoot` and `submission`)   |

`ngx-error-stack` depends only on the surface of `FieldState` (`invalid`, `touched`, `dirty`, `errors`) and `ValidationError` (`kind`, `message`, optional `issue` for Standard Schema errors).

## Installation

```bash
ng add ngx-error-stack
```

The schematic asks for one option (or pass it as a flag) and requires Angular 21.2+:

| Option   | Values                                                         | Default             | Description                            |
| -------- | -------------------------------------------------------------- | ------------------- | -------------------------------------- |
| `showOn` | `touched`, `dirty`, `touched-or-submit`, `submit`, `immediate` | `touched-or-submit` | When validation errors become visible. |

```bash
ng add ngx-error-stack --showOn=submit
```

The schematic:

1. Adds `provideErrorStack(...)` to the `providers` of every `app.config.ts` in the workspace (idempotent: running it again leaves an existing configuration untouched). It aborts with a clear message on Angular versions below 21.2.
2. Generates `.agents/skills/ngx-error-stack/SKILL.md` so AI agents follow the library conventions, including i18n and multi-error guidance.

Manual installation:

```bash
npm install ngx-error-stack
```

## Quick start

### 1. Configure the library (`app.config.ts`)

```ts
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

`provideErrorStack()` has a sensible default configuration even if you do not call it, but registering it is recommended so messages are centralized.

### 2. Create the Signal Form

```ts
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

You can also bind the field explicitly when there is no `[formField]` on the element:

```html
<input [ngxErrorControl]="loginForm.email" [submitted]="errForm.submitted()" />
```

The directive works on any element (for example a custom control wrapper); it injects the error node after the host and falls back to focusing a focusable descendant on submit. To replace the default `<span role="alert">` markup, register a custom `errorComponent` (see [Custom error component](#custom-error-component)).

## Multiple errors

By default each field renders only its first error. Set `errorDisplay: 'all'` to render every error for a field:

```ts
provideErrorStack({
  errorDisplay: 'all', // 'first' (default) | 'all'
});
```

- With `errorDisplay: 'all'`, `ngxErrorControl` renders the messages inside a **single container live region** by default: one `<span role="alert" id="ngx-error-N">` holding one child `<span>` per message, so screen readers announce them as a block and `aria-describedby` points to a single id. Set `errorLiveRegion: 'per-error'` to render one `role="alert"` node per message with its own id instead (useful to link individual errors from a summary). With a custom `errorComponent`, the contract decides the mode: see [Custom error component](#custom-error-component).
- Errors are rendered in the order returned by Signal Forms (`errors()`): validator registration order for native validators, or the schema's issue order for `validateStandardSchema()`. With `errorDisplay: 'first'`, the first error in that order is displayed. If you need a different order, register your validators in that order in the form schema.

### Standard Schema (Zod, Valibot, ...)

Angular's Signal Forms exposes `validateStandardSchema(path, schema)` for Standard Schema-compatible validators:

```ts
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

Zod issues arrive with `kind: 'standardSchema'`, `issue.code` and `issue.message`. Each issue becomes an error on its field, so a field can have multiple errors (for example `too_small` and `invalid_format`); use `errorDisplay: 'all'` to display all of them. The library does not depend on Zod or Standard Schema: it only reads the error object structurally.

## Error summary with `visibleErrors()`

The library intentionally does not ship a summary component. Instead, `ngxErrorForm` exposes a signal with every currently visible error for the controls registered through `ngxErrorControl`:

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

Each `ErrorSummaryItem` has:

| Field       | Description                                                                 |
| ----------- | --------------------------------------------------------------------------- |
| `errorId`   | Id of the inline error node (or its deterministic id if not rendered inline). |
| `controlId` | Id of the associated control, when it has one.                              |
| `kind`      | Validator `kind` (`required`, `email`, `standardSchema`, ...).              |
| `message`   | Resolved error message.                                                     |
| `label`     | Accessible label resolved from `aria-label`, `aria-labelledby` or `<label>`. |
| `focus()`   | Focuses the associated control.                                             |

Items are returned in DOM order and preserve the error order returned by Signal Forms for each field. `errorDisplay` only affects inline rendering, not `visibleErrors()`. Use `errForm.hasErrors()` as a short check for whether there is at least one visible error.

## Custom error component

You can replace the built-in `<span role="alert">` with your own component without losing any library behaviour (`showOn`, message resolution, `aria-invalid` / `aria-describedby` on the control, focus on the first invalid control and cleanup).

**1. Implement `NgxErrorComponentContract`:**

```ts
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

```ts
provideErrorStack({
  showOn: 'touched-or-submit',
  errorComponent: BubbleErrorComponent,
});
```

**3. Keep using `[ngxErrorControl]` as usual.** The custom component is rendered in the same place (right after the control), receives the resolved message and a unique `errorId`, updates its inputs when the error changes, and is destroyed when the error hides. With `errorDisplay: 'all'`, one instance is rendered per visible error.

- **You own the accessibility markup of your component:** it must render an element with `[id]="errorId()"` and `role="alert"` so `aria-describedby` resolves and assistive technologies announce the error. The library does not inject `role="alert"` or the id into your template — it only passes the inputs and wires the host control's ARIA. Both contracts document this requirement in their JSDoc (`NgxErrorComponentContract` and `NgxErrorComponentBatchContract`).
- `defaultErrorClass` applies only to the built-in `<span>`; style your component with your own classes.
- The library still owns the ARIA on the control (`aria-invalid` and `aria-describedby`, preserving your tokens), `showOn`, message resolution and focus management.

### Batch mode: one component for all errors

If you prefer a single instance that receives every visible message (the custom-component counterpart of `errorLiveRegion: 'container'`), implement `NgxErrorComponentBatchContract` instead — declare a `messages` input and the library switches to batch mode automatically:

```ts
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

- One instance is rendered no matter how many errors are visible; `messages()` holds every message in Signal Forms order and is updated on each change. The instance is destroyed when the last error hides.
- Ids are unique and never collide: `errorId()` is the container id (e.g. `ngx-error-7`) and goes to `aria-describedby`; `errorIds()` holds one id per message with a 1-based suffix (`ngx-error-7-1`, `ngx-error-7-2`, ...) and matches what `visibleErrors()` exposes.
- As in per-error mode, **the component must render `[id]="errorId()"` and `role="alert"` on its container** — the library never modifies your template. Without `role="alert"` the messages are still associated via `aria-describedby`, but they are not announced as a live region when they appear.
- The mode is detected from the component (a `messages` input means batch); no configuration is needed. `errorLiveRegion` only applies to the built-in error nodes.

## Display strategies

Set globally with `provideErrorStack({ showOn })`:

| Strategy            | Error is visible when…                                                     |
| ------------------- | -------------------------------------------------------------------------- |
| `immediate`         | the field is invalid.                                                      |
| `touched`           | the field is invalid and touched.                                          |
| `dirty`             | the field is invalid and dirty.                                            |
| `submit`            | the field is invalid and the form was submitted.                           |
| `touched-or-submit` | the field is invalid and (touched or the form was submitted). **Default.** |

## Message resolution

`ErrorResolverService` resolves messages in this order:

1. **Standard Schema formatter** (only for `kind: 'standardSchema'`): if `messages.standardSchema` is configured, it is used first. It receives the full error including `error.issue` (`code`, `message`, `path`). If it returns a blank string or throws, resolution falls through to the issue message.
2. **Explicit message** from the Signal Forms schema:
   ```ts
   required(path.email, { message: 'We need your email to sign you in' });
   ```
3. **Global catalog** keyed by validator `kind`:
   ```ts
   provideErrorStack({
     messages: {
       required: () => 'Campo obligatorio',
       minLength: ({ minLength }) => `Mínimo ${minLength} caracteres`,
       taken: ({ value }) => `${value} ya está registrado`,
     },
   });
   ```
   Formatters receive the full Signal Forms error object, so validator parameters (`minLength`, `maxLength`, `min`, `max`, `pattern`, custom fields) are available for interpolation.
4. **Safe fallback:** `Invalid field (<kind>)`.

The default catalog is exported as `NGX_DEFAULT_ERROR_MESSAGES`. Custom `messages` are merged over it automatically, so you only override what you need. `ErrorResolverService.resolveAll(errors)` returns every error resolved, preserving the order returned by Signal Forms.

## Internationalization (i18n)

Internationalization is external to the library: the default catalog is a plain set of messages, and you translate or replace it through `provideErrorStack({ messages })`. `@angular/localize` does **not** automatically translate the library defaults; override the keys with `$localize` messages instead.

### `@angular/localize` (compile-time)

Add `$localize` to the message formatters you want to localize, then use the standard Angular workflow (`ng extract-i18n`, translation files, `ng build --localize`):

```ts
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig = {
  providers: [
    provideErrorStack({
      messages: {
        required: () => $localize`:@@errors.required:This field is required`,
        minLength: ({ minLength }) =>
          $localize`:@@errors.minLength:Minimum length is ${minLength}:minLength: characters`,
      },
    }),
  ],
};
```

Custom `messages` are merged over the default catalog automatically, so you can translate only the keys you use. Each locale is a separate build, as with any `@angular/localize` app.

### Runtime i18n (Transloco, ngx-translate, ...)

Put the translator call inside the message formatter. Formatters are evaluated inside a `computed`, so reading a translation signal makes messages update reactively when the language changes:

```ts
provideErrorStack({
  messages: {
    required: () => translate('errors.required'),
  },
});
```

### Translating Standard Schema / Zod messages

Zod issues arrive with their own `message` (used by default). To centralize or translate them, configure `messages.standardSchema`; it receives the full error and takes precedence over the issue message:

```ts
provideErrorStack({
  messages: {
    standardSchema: (error) => {
      const issue = (error as { issue?: { code?: string; message?: string } }).issue;
      switch (issue?.code) {
        case 'too_small':
          return translate('errors.too_small');
        case 'invalid_format':
          return translate('errors.invalid_format');
        default:
          return issue?.message ?? 'Invalid value';
      }
    },
  },
});
```

You can also localize Zod itself with its own locale configuration; in that case its issue messages are already translated and you do not need `messages.standardSchema`.

## Configuration

```ts
export interface ErrorStackConfig {
  showOn?: ErrorDisplayStrategy; // default: 'touched-or-submit'
  focusFirstInvalidOnSubmit?: boolean; // default: true
  defaultErrorClass?: string; // default: 'ngx-error-message' (auto-injected nodes only)
  messages?: Record<string, (params) => string>; // merged over NGX_DEFAULT_ERROR_MESSAGES
  errorDisplay?: 'first' | 'all'; // default: 'first'
  errorComponent?: NgxErrorComponentType | null; // custom error component
  errorLiveRegion?: 'per-error' | 'container'; // default: 'container' with 'all', 'per-error' with 'first'
  submitAnnouncement?: boolean | ((errorCount: number) => string); // default: true
}
```

- `focusFirstInvalidOnSubmit` uses the controls registered through `ngxErrorControl` (DOM order) and falls back to `[aria-invalid="true"], .ng-invalid`.
- `defaultErrorClass` accepts several classes separated by spaces, e.g. `'text-sm text-red-600'`.
- `errorComponent` replaces the built-in error nodes injected by `[ngxErrorControl]`; see [Custom error component](#custom-error-component).
- `errorLiveRegion` controls how several visible errors are announced. The default is `'container'` when `errorDisplay: 'all'` (one `role="alert"` node holding one message child per error) and `'per-error'` when `errorDisplay: 'first'`. `'container'` only affects the built-in error nodes, not a custom `errorComponent`.
- `submitAnnouncement` controls the hidden `role="status"` live region injected inside `<form ngxErrorForm>`: on submit it announces how many errors are visible (`The form has N errors`). Pass a function to customize the text (e.g. for i18n) or `false` to disable it.

## Accessibility

- Error nodes have `role="alert"` (an assertive live region). With `errorDisplay: 'all'` the messages are wrapped by default in a single `role="alert"` container (announced as one block, `aria-describedby` points to one id). Set `errorLiveRegion: 'per-error'` to keep one `role="alert"` node per message with its own id — useful to link individual errors from a custom summary.
- Fields with a `required` validator get `aria-required="true"` while the field is required (the attribute is restored or removed only when the library owns it).
- **Group controls (radios / checkboxes):** when native `<input type="radio">` or `<input type="checkbox">` controls carrying `ngxErrorControl` live inside a group container (`<fieldset>`, `[role="radiogroup"]` or `[role="group"]`), the group owns the ARIA and the error node: `aria-invalid` / `aria-describedby` are set on the group element, a single error node is injected after it, and the other controls in the group stay passive (no duplicate messages, no per-radio ARIA). The `<legend>` is used as the label in `visibleErrors()`, and submit focuses the first focusable control inside the group. Controls outside a group container keep the regular per-control behaviour.
- `ngxErrorControl` sets `aria-invalid="true"` and adds its error node id(s) to `aria-describedby` while errors are visible, then removes only its own ids. Existing tokens and dynamic `[attr.aria-describedby]` / `[attr.aria-invalid]` bindings are preserved.
- `ngxErrorForm` prevents the native form submission (page reload) by default, including on plain `<form ngxErrorForm>` elements without `[formRoot]`. Use `[preventDefault]="false"` to keep the native submit. It also focuses and scrolls to the first invalid control on submit, skipping non-focusable controls and falling back to focusable descendants. Scrolling uses `behavior: 'auto'`, so the animation (and `prefers-reduced-motion` handling) is decided by your CSS `scroll-behavior`, not by the library.
- `ngxErrorForm` clears the submitted state automatically on the native `reset` event; call `errForm.resetSubmission()` when resetting programmatically (`form.reset()`).
- On submit, `ngxErrorForm` announces the number of visible errors through a hidden polite live region (`role="status"`), so screen-reader users get form-level feedback even when focus moves. Customize with `submitAnnouncement: (count) => '...'` or disable with `submitAnnouncement: false`.

## API

| Export                                                                                                               | Kind             | Description                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------- |
| `provideErrorStack(config?)`                                                                                         | function         | Registers `NGX_ERROR_STACK_CONFIG`.                                        |
| `NGX_ERROR_STACK_CONFIG`                                                                                             | `InjectionToken` | Resolved configuration.                                                    |
| `ErrorResolverService`                                                                                               | service          | `resolve(error)` and `resolveAll(errors)`.                                 |
| `NgxErrorFormDirective` (`ngxErrorForm`)                                                                             | directive        | Submit tracking + auto-focus + native submit prevention; exposes `submitted`, `visibleErrors`, `hasErrors`, `preventDefault` and `resetSubmission()`. |
| `NgxErrorControlDirective` (`ngxErrorControl`)                                                                       | directive        | Auto-injected error node(s) + ARIA wiring.                                 |
| `NGX_DEFAULT_ERROR_MESSAGES`                                                                                         | const            | Default message catalog (override with `messages`).                        |
| `NgxErrorComponentContract`, `NgxErrorComponentBatchContract`, `NgxErrorComponentType`              | types            | Contracts (per-error and batch container) and component type for custom error components. |
| `ErrorStackConfig`, `ErrorDisplayStrategy`, `ErrorDisplayMode`, `ErrorMessageFn`, `SignalValidationError`, `ResolvedError`, `ErrorSummaryItem`, `FieldStateLike`, `FieldLike` | types            | Public types.                                                              |

## Roadmap

- **v0.1.0:** core MVP (`provideErrorStack`, `ngxErrorForm`).
- **v0.2.0:** zero-HTML `[ngxErrorControl]` directive.
- **v0.3.0:** `ng add` schematic + `SKILL.md` generation.
- **v1.0.0 (current):** Signal Forms only — Angular 21.2+/22, shared `ngx-error-stack/core` entry point, simplified `ng add`, multi-error, `visibleErrors()` and Standard Schema support.

## Development

This repository is a classic Angular CLI workspace containing the library in `projects/ngx-error-stack`.

```bash
npm test                # Vitest unit tests for the library
npm run test:schematics # ng-add schematic tests
npm run build           # ng-packagr build + compiled schematics + assets into dist/ngx-error-stack
npm run pack            # build and create ngx-error-stack-1.0.0.tgz
npm start               # build the library and serve the demo/docs app (projects/demo)
npm run build:demo      # build library + schematics + demo app
npm run test:demo       # demo app tests
npm run test:all        # library + schematics + demo tests
```
