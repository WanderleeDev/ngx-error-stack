import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { Schema } from './schema';

// ── Project setup defaults (mirrors DEFAULT_ERROR_STACK_CONFIG) ─────────────

const LIBRARY_DEFAULTS = {
  showOn: 'touched-or-submit',
  errorDisplay: 'first',
  defaultErrorClass: 'ngx-error-message',
};

interface SkillConfig {
  project: string;
  showOn: string;
  errorDisplay: string;
  defaultErrorClass: string;
}

// ── SKILL content (Tier 2 — loaded on activation) ───────────────────────────

const SKILL_CONTENT = (config: SkillConfig) => `---
name: ngx-error-stack
description: Rules and patterns for displaying accessible validation errors in Angular Signal Forms using ngx-error-stack. Covers provideErrorStack configuration, ngxErrorControl/ngxErrorForm directives, custom error components, error summaries, accessibility and i18n.
compatibility: Angular 21.2+ with Signal Forms (@angular/forms/signals). TypeScript.
metadata:
  author: WanderleeDev
  version: '1.1.0'
---

# ngx-error-stack

Headless, signal-first validation error engine for Angular Signal Forms (21.2+). Directive-only: zero CSS, zero boilerplate, ARIA wired automatically.

Project setup for project \`${config.project}\`: display strategy \`${config.showOn}\`, error display \`${config.errorDisplay}\`, default error class \`${config.defaultErrorClass}\`. All imports come from \`ngx-error-stack\`.

## Interaction Rules

- **MANDATORY RULE**: If the user asks for error UI (messages, styling, custom error markup), you **MUST** ask them to choose:
  - **Inline errors** (\`[ngxErrorControl]\`) — auto-injected \`<span role="alert">\` nodes, zero HTML.
  - **Custom error component** — implement \`NgxErrorComponentContract\`: one container instance receiving every visible message (\`messages\` + \`errorIds\` + \`errorId\` inputs; a single message with \`errorDisplay: 'first'\`, all of them with \`'all'\`).
- **Exception**: If the user explicitly states the approach, skip the question and implement it directly.
- **Messages Inquiry**: Ask whether validation messages should be centralized in \`provideErrorStack({ messages })\` (recommended) or written inline per validator. The default catalog is merged under any custom \`messages\`, so only overridden keys need to be written.
- **DO NOT** generate code or configs until the user responds to these questions.

## Constraints & Rules

- Call \`provideErrorStack()\` **once** in root \`app.config.ts\`. Keep validation messages centralized there (\`required\`, \`email\`, \`minLength\`, \`min\`, \`max\`, \`pattern\`, ...) instead of repeating messages per field.
- **Avoid Inline Boilerplate:** Do NOT write manual \`@if (field().invalid() && field().touched())\` blocks for error messages. Use the \`[ngxErrorControl]\` directive.
- **Form Root Tracking:** Attach \`ngxErrorForm #errForm="ngxErrorForm"\` to \`<form>\` elements (alongside \`[formRoot]\` when using Signal Forms) so submission state and automatic focus on the first invalid control work out of the box. \`ngxErrorControl\` reads the submit state from the ancestor \`ngxErrorForm\` automatically. Import BOTH directives in the component: forgetting \`NgxErrorFormDirective\` leaves \`ngxErrorForm\` as a dead attribute with no warning (no live region, no submit tracking, no ARIA).
- **Zero-HTML Directive:** For native inputs bound with \`[formField]\`, prefer \`<input [formField]="form.email" ngxErrorControl />\`. It injects the error node(s) right after the input and wires \`aria-invalid\` + \`aria-describedby\`. Use \`[ngxErrorControl]="form.email"\` when the field cannot be read from \`[formField]\`.
- **Reset:** Call \`errForm.resetSubmission()\` when resetting the form so submit-based errors are cleared.
- **Custom markup outside the directive:** use \`errForm.visibleErrors()\` (each item has \`errorId\`, \`controlId\`, \`kind\`, \`message\`, \`label\` and \`focus()\`) — the library intentionally ships no summary component. See [references/api-reference.md](references/api-reference.md) and the summary example in [assets/error-summary.ts](assets/error-summary.ts).
- The library applies **no CSS**. The only styling hook is \`defaultErrorClass\`, applied to auto-injected error nodes.

## References and Guides

For detailed instructions and implementations, see these sub-guides:
- **API Reference & Config options**: [references/api-reference.md](references/api-reference.md)
- **Accessibility (live regions, groups, announcements)**: [references/accessibility.md](references/accessibility.md)
- **Internationalization (i18n)**: [references/i18n.md](references/i18n.md)

## Component Examples
- **Error Summary Example**: [assets/error-summary.ts](assets/error-summary.ts)

## Anti-patterns

- Do NOT hand-write \`aria-invalid\` / \`aria-describedby\` / \`role="alert"\` on controls — the directive wires them.
- Do NOT hand-wire ARIA on individual radios/checkboxes of a group — put \`ngxErrorControl\` on the controls and let the first one own the group-level ARIA.
- Do NOT re-register \`provideErrorStack()\` in feature-level providers.
- Do NOT expect \`@angular/localize\` to translate the library defaults automatically — override \`messages\` (see [references/i18n.md](references/i18n.md)).
- Do NOT reorder or filter \`visibleErrors()\` assuming library priority — errors keep the Signal Forms order; register validators in the desired priority order.
`;

// ── references/api-reference.md (Tier 3 — loaded on demand) ─────────────────

const API_REFERENCE = `# ngx-error-stack API Reference

## provideErrorStack(config?)

Call once in root \`app.config.ts\`. Returns \`EnvironmentProviders\`.

\`\`\`typescript
provideErrorStack({
  showOn: 'touched-or-submit', // 'touched' | 'dirty' | 'touched-or-submit' | 'submit' | 'immediate'
  focusFirstInvalidOnSubmit: true, // scroll + focus the first invalid control on submit
  defaultErrorClass: 'ngx-error-message', // CSS class(es) for auto-injected nodes (space-separated)
  messages: {}, // catalog of formatters keyed by validator kind, merged over the defaults
  errorDisplay: 'first', // 'first' (default) or 'all' (single container live region)
  errorComponent: null, // custom component implementing NgxErrorComponentContract
  submitAnnouncement: true, // true | false | (errorCount) => string
})
\`\`\`

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| \`showOn\` | \`ErrorDisplayStrategy\` | \`'touched-or-submit'\` | When errors become visible. |
| \`focusFirstInvalidOnSubmit\` | \`boolean\` | \`true\` | Scroll + focus first invalid control on submit. |
| \`defaultErrorClass\` | \`string\` | \`'ngx-error-message'\` | Class(es) on auto-injected error nodes. |
| \`messages\` | \`ErrorMessages\` | built-in catalog | \`Record<kind, (params) => string>\`, merged over defaults. |
| \`errorDisplay\` | \`'first' \\| 'all'\` | \`'first'\` | Inline rendering mode; also derives the live-region shape (see accessibility guide). |
| \`errorComponent\` | component \\| \`null\` | \`null\` | Replaces the default \`<span>\`; keeps ARIA, timing and focus. |
| \`submitAnnouncement\` | \`boolean \\| fn\` | \`true\` | Hidden \`role="status"\` announcement on submit. |

### Default message catalog

\`required\`, \`email\`, \`minLength\`, \`maxLength\`, \`min\`, \`max\`, \`pattern\`, \`parse\`. Formatters receive the full Signal Forms error, so validator parameters (\`minLength\`, \`max\`, \`pattern\`, ...) can be interpolated. Any \`messages\` you pass are merged over the defaults — override only the keys you need.

## Directives

### \`[ngxErrorControl]\`

Attaches a control to the error engine. On the same element as \`[formField]\` it reads the field automatically; otherwise pass it explicitly: \`[ngxErrorControl]="form.email"\`. Injects error node(s) after the element and wires \`aria-invalid\` + \`aria-describedby\` + \`aria-required\` (when a \`required\` validator exists).

### \`ngxErrorForm\` (exported as \`ngxErrorForm\`)

\`\`\`html
<form [formRoot]="form" ngxErrorForm #errForm="ngxErrorForm"> ... </form>
\`\`\`

| Member | Type | Description |
| --- | --- | --- |
| \`visibleErrors()\` | \`Signal<readonly ErrorSummaryItem[]>\` | Every currently visible error, DOM order, Signal Forms order preserved per field. |
| \`hasErrors()\` | \`Signal<boolean>\` | Whether any visible error exists. |
| \`submitted()\` | \`Signal<boolean>\` | Whether the form was submitted since the last \`resetSubmission()\`. |
| \`resetSubmission()\` | \`()\` | Clears submit state so submit-based errors hide. |

### \`ErrorSummaryItem\`

| Field | Type | Description |
| --- | --- | --- |
| \`errorId\` | \`string\` | Id of the inline error node (deterministic when not rendered inline). |
| \`controlId\` | \`string \\| null\` | Id of the associated control, when it has one. |
| \`kind\` | \`string\` | Validator kind (\`required\`, \`email\`, \`standardSchema\`, ...). |
| \`message\` | \`string\` | Resolved message. |
| \`label\` | \`string \\| null\` | Accessible label of the control, when resolvable. |
| \`focus()\` | \`()\` | Focuses the associated control. |

\`errorDisplay\` only affects inline rendering — \`visibleErrors()\` is always complete.

## Custom error components

### \`NgxErrorComponentContract\` (the only contract)

One container instance per field receives every visible message: a single message with \`errorDisplay: 'first'\`, all of them with \`'all'\`. Signal inputs: \`messages\`, \`errorIds\`, \`errorId\`. The container **MUST** render \`[id]="errorId()"\` and \`role="alert"\` — the library never adds them to your markup — and each message SHOULD bind \`[id]="errorIds()[$index]"\` (container id \`ngx-error-7\`, item ids \`ngx-error-7-1\`, \`ngx-error-7-2\`, ... — always unique and matching \`visibleErrors()\`). Register with \`provideErrorStack({ errorComponent: MyErrorComponent })\` and keep using \`ngxErrorControl\`. The instance is created when the first error becomes visible and destroyed when there are none, so \`messages()\` is never empty.

\`\`\`html
<ul [id]="errorId()" role="alert">
  @for (message of messages(); track $index) {
    <li [id]="errorIds()[$index]">{{ message }}</li>
  }
</ul>
\`\`\`

## Error ordering and priority

Errors render in the order returned by Signal Forms (\`errors()\`): validator registration order for native validators, or the schema's issue order for \`validateStandardSchema()\` (Zod, Valibot, ...). The library does not reorder errors; to change priority, register validators in the desired order in the form schema.

## Standard Schema

Zod issues arrive as \`kind: 'standardSchema'\` with \`issue.code\` and \`issue.message\`. The issue's own \`message\` is used by default; configure \`messages.standardSchema\` to centralize or translate them (it takes precedence and receives the full error including \`error.issue\`).
`;

// ── references/accessibility.md (Tier 3 — loaded on demand) ─────────────────

const ACCESSIBILITY = `# Accessibility: live regions, groups and announcements

## Live region modes (derived, not configurable)

There is no live-region option: the shape is derived from \`errorDisplay\`.

- \`errorDisplay: 'first'\` (default): the single visible error is its own \`role="alert"\` node.
- \`errorDisplay: 'all'\`: the built-in error nodes are wrapped in a **single container live region** (\`role="alert"\` holding one child per message; \`aria-describedby\` points to one id), because several concurrent \`role="alert"\` nodes are unreliable for screen readers.

## Radio/checkbox groups

Wrap native radios or checkboxes in a group container (\`<fieldset>\` with \`<legend>\`, \`[role="radiogroup"]\` or \`[role="group"]\`) and put \`ngxErrorControl\` on the controls. The first control in the group owns the error node and the group-level ARIA (\`aria-invalid\` / \`aria-describedby\` on the container, error node injected after it); the remaining controls stay passive, so there are no duplicate messages or per-radio ARIA. Do not hand-wire ARIA on the individual radios.

## Submit announcement

\`<form ngxErrorForm>\` injects a hidden \`role="status"\` polite live region that announces how many errors are visible on submit.

- \`submitAnnouncement: true\` (default): built-in text (\`The form has N errors\`).
- Function: custom text from the error count — ideal for i18n: \`provideErrorStack({ submitAnnouncement: (count) => \`\\\${count} campos inválidos\\\` })\`.
- \`false\`: disables the region.

## Automatic ARIA

- \`aria-required="true"\` is added automatically to controls with a \`required\` validator. Do not duplicate it manually.
- \`aria-invalid\` and \`aria-describedby\` are managed by \`[ngxErrorControl]\`; custom error components must render \`[id]="errorId()"\` and \`role="alert"\` themselves (the library never touches your markup).
`;

// ── references/i18n.md (Tier 3 — loaded on demand) ──────────────────────────

const I18N = `# Internationalization (i18n)

Internationalization is external to the library: the default catalog is a plain set of messages, and you translate or replace it through \`provideErrorStack({ messages })\`. Do not expect \`@angular/localize\` to translate the library defaults automatically.

## \`@angular/localize\` (compile-time)

Override the keys you want to localize with \`$localize\` tagged strings in your app config, then run \`ng extract-i18n\` and \`ng build --localize\` as usual. Custom \`messages\` are merged over the defaults automatically, so you can translate only the keys you use.

\`\`\`typescript
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig = {
  providers: [
    provideErrorStack({
      messages: {
        required: () => $localize\`:@@errors.required:This field is required\`,
        minLength: ({ minLength }) =>
          $localize\`:@@errors.minLength:Minimum length is \${minLength}:minLength: characters\`,
      },
    }),
  ],
};
\`\`\`

## Runtime i18n (Transloco, ngx-translate, ...)

Put the translator call inside the message formatter. Formatters are evaluated inside a \`computed\`, so reading a translation signal makes messages update reactively when the language changes.

\`\`\`typescript
provideErrorStack({
  messages: {
    required: () => translate('errors.required'),
  },
});
\`\`\`

## Standard Schema / Zod

Zod issues arrive as \`kind: 'standardSchema'\` with \`issue.code\` and \`issue.message\`. Their own \`message\` is used by default; configure \`messages.standardSchema\` to centralize or translate them (it takes precedence over the issue message, and receives the full error including \`error.issue\`).

\`\`\`typescript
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
\`\`\`

## Submit announcement

Translate the submit announcement through the function form:

\`\`\`typescript
provideErrorStack({
  submitAnnouncement: (count) => translate('errors.summary', { count }),
});
\`\`\`
`;

// ── assets/error-summary.ts (Tier 3 — pure TypeScript, read on demand) ──────

const TEMPLATE_ERROR_SUMMARY = `import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgxErrorFormDirective } from 'ngx-error-stack';

/**
 * Error summary driven by ngxErrorForm.visibleErrors().
 *
 * Usage:
 *   <form [formRoot]="form" ngxErrorForm #errForm="ngxErrorForm">
 *     @if (errForm.hasErrors()) {
 *       <app-error-summary [form]="errForm" />
 *     }
 *   </form>
 *
 * The library intentionally ships no summary component; this is the
 * reference implementation you are meant to copy and restyle.
 */
@Component({
  selector: 'app-error-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    <div role="alert" aria-label="Form errors">
      <ul>
        @for (error of form().visibleErrors(); track error.errorId) {
          <li>
            <button type="button" (click)="error.focus()">
              {{ error.label ? error.label + ': ' : '' }}{{ error.message }}
            </button>
          </li>
        }
      </ul>
    </div>
  \`,
})
export class ErrorSummary {
  // Template reference of the form directive: <app-error-summary [form]="errForm" />
  readonly form = input.required<NgxErrorFormDirective>();
}
`;

// ── Schematic logic ─────────────────────────────────────────────────────────

const SKILL_ROOT = '.agents/skills/ngx-error-stack';

function skillFiles(config: SkillConfig): { path: string; content: string }[] {
  return [
    { path: `${SKILL_ROOT}/SKILL.md`, content: SKILL_CONTENT(config) },
    { path: `${SKILL_ROOT}/references/api-reference.md`, content: API_REFERENCE },
    { path: `${SKILL_ROOT}/references/accessibility.md`, content: ACCESSIBILITY },
    { path: `${SKILL_ROOT}/references/i18n.md`, content: I18N },
    { path: `${SKILL_ROOT}/assets/error-summary.ts`, content: TEMPLATE_ERROR_SUMMARY },
  ];
}

/**
 * Writes (or updates) every skill file. Safe to run repeatedly: existing
 * files are overwritten, missing ones are created.
 */
export function generateSkill(tree: Tree, context: SchematicContext, config: SkillConfig): void {
  for (const file of skillFiles(config)) {
    if (tree.exists(file.path)) {
      tree.overwrite(file.path, file.content);
      context.logger.info(` \u001b[32m✔\u001b[0m ${file.path} (updated)`);
    } else {
      tree.create(file.path, file.content);
      context.logger.info(` \u001b[36mA\u001b[0m ${file.path}`);
    }
  }
}

interface WorkspaceProject {
  root?: string;
  sourceRoot?: string;
}

/**
 * Derives the skill config for a standalone run: the project name comes from
 * the option (or the first application project in angular.json), and the
 * display options are read from the existing `provideErrorStack(...)` call in
 * the project's app.config.ts when present, falling back to library defaults.
 */
function resolveConfig(tree: Tree, options: Schema): SkillConfig {
  const config: SkillConfig = { project: '(project)', ...LIBRARY_DEFAULTS };

  let workspace: { projects?: Record<string, WorkspaceProject> } | null = null;
  if (tree.exists('/angular.json')) {
    try {
      workspace = JSON.parse(tree.readText('/angular.json'));
    } catch {
      workspace = null;
    }
  }

  if (options.project) {
    config.project = options.project;
  } else if (workspace?.projects) {
    const firstApp = Object.entries(workspace.projects).find(
      ([, project]) => !project.root || !project.root.includes('libs/'),
    );
    if (firstApp) config.project = firstApp[0];
  }

  if (workspace?.projects?.[config.project]) {
    const project = workspace.projects[config.project];
    const sourceRoot = project.sourceRoot ?? (project.root ? `${project.root}/src` : 'src');
    const appConfigPath = `/${sourceRoot}/app/app.config.ts`.replace(/\/+/g, '/');
    if (tree.exists(appConfigPath)) {
      const content = tree.readText(appConfigPath);
      const call = /provideErrorStack\(\{([\s\S]*?)\}\)/.exec(content);
      if (call) {
        const body = call[1];
        const read = (key: string) =>
          new RegExp(`${key}:\\s*'([^']+)'`).exec(body)?.[1];
        config.showOn = read('showOn') ?? config.showOn;
        config.errorDisplay = read('errorDisplay') ?? config.errorDisplay;
        config.defaultErrorClass = read('defaultErrorClass') ?? config.defaultErrorClass;
      }
    }
  }

  return config;
}

export function skill(options: Schema): Rule {
  return (tree: Tree, context: SchematicContext) => {
    const config = resolveConfig(tree, options);
    context.logger.info(`Generating AI agent skill for project: ${config.project}`);
    generateSkill(tree, context, config);
    return tree;
  };
}
