import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { HostTree } = require('@angular-devkit/schematics');
const { SchematicTestRunner } = require('@angular-devkit/schematics/testing');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const collectionPath = resolve(root, 'dist/ngx-error-stack/schematics/collection.json');
const SKILL_ROOT = '/.agents/skills/ngx-error-stack';
const SKILL_PATH = `${SKILL_ROOT}/SKILL.md`;
const SKILL_API_PATH = `${SKILL_ROOT}/references/api-reference.md`;
const SKILL_A11Y_PATH = `${SKILL_ROOT}/references/accessibility.md`;
const SKILL_I18N_PATH = `${SKILL_ROOT}/references/i18n.md`;
const SKILL_SUMMARY_PATH = `${SKILL_ROOT}/assets/error-summary.ts`;
const APP_CONFIG_PATH = '/projects/app/src/app/app.config.ts';
const PROVIDERS_PATH = '/projects/app/src/app/app.providers.ts';

const APP_CONFIG = `import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
  ],
};
`;

const PROVIDER_CALL =
  /provideErrorStack\(\{ showOn: 'touched-or-submit', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\)/;

function runNgAdd(tree, options = {}) {
  const runner = new SchematicTestRunner('ngx-error-stack', collectionPath);
  return runner.runSchematic('ng-add', options, tree);
}

function seedWorkspace() {
  const tree = new HostTree();
  tree.create(
    '/angular.json',
    JSON.stringify({
      version: 1,
      projects: {
        app: {
          projectType: 'application',
          root: 'projects/app',
          sourceRoot: 'projects/app/src',
        },
        lib: {
          projectType: 'library',
          root: 'projects/lib',
          sourceRoot: 'projects/lib/src',
        },
      },
    }),
  );
  tree.create(APP_CONFIG_PATH, APP_CONFIG);
  return tree;
}

test('configures the selected app.config.ts and generates SKILL.md', async () => {
  const tree = await runNgAdd(seedWorkspace(), { project: 'app', showOn: 'touched' });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /import \{ provideErrorStack \} from 'ngx-error-stack';/);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'touched', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\)/,
  );
  assert.match(config, /provideBrowserGlobalErrorListeners\(\),/);

  const skill = tree.readContent(SKILL_PATH);
  assert.match(skill, /name: ngx-error-stack/);
  assert.match(skill, /for project `app`/);
  assert.match(
    skill,
    /display strategy `touched`, error display `first`, default error class `ngx-error-message`/,
  );
  assert.match(skill, /errorDisplay/);
  assert.match(skill, /visibleErrors\(\)/);
  assert.match(skill, /NgxErrorComponentContract/);
  assert.match(skill, /references\/api-reference\.md/);
  assert.match(skill, /assets\/error-summary\.ts/);
  assert.doesNotMatch(skill, /errorLiveRegion/);
  assert.doesNotMatch(skill, /base language/);
  assert.doesNotMatch(skill, /NGX_ERROR_MESSAGES_ES/);
  assert.doesNotMatch(skill, /NgxErrorComponentBatchContract/);

  const api = tree.readContent(SKILL_API_PATH);
  assert.match(api, /provideErrorStack\(config\?\)/);
  assert.match(api, /focusFirstInvalidOnSubmit/);
  assert.match(api, /ErrorSummaryItem/);
  assert.match(api, /NgxErrorComponentContract/);
  assert.match(api, /messages/);
  assert.match(api, /errorIds/);
  assert.match(api, /container live region|errorDisplay: 'all'/);
  assert.doesNotMatch(api, /NgxErrorComponentBatchContract/);

  const a11y = tree.readContent(SKILL_A11Y_PATH);
  assert.match(a11y, /role="alert"/);
  assert.match(a11y, /role="status"/);
  assert.match(a11y, /radiogroup/);

  const i18n = tree.readContent(SKILL_I18N_PATH);
  assert.match(i18n, /Internationalization \(i18n\)/);
  assert.match(i18n, /@angular\/localize/);

  const summary = tree.readContent(SKILL_SUMMARY_PATH);
  assert.match(summary, /visibleErrors\(\)/);
  assert.match(summary, /error\.focus\(\)/);
  assert.match(summary, /input\.required<NgxErrorFormDirective>/);
});

test('uses touched-or-submit defaults when only the project is provided', async () => {
  const tree = await runNgAdd(seedWorkspace(), { project: 'app' });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /import \{ provideErrorStack \} from 'ngx-error-stack';/);
  assert.match(config, PROVIDER_CALL);
  assert.doesNotMatch(config, /NGX_ERROR_MESSAGES_ES/);

  const skill = tree.readContent(SKILL_PATH);
  assert.match(skill, /display strategy `touched-or-submit`/);
  assert.match(skill, /error display `first`/);
  assert.match(skill, /default error class `ngx-error-message`/);
});

test('writes errorDisplay and defaultErrorClass options into config and SKILL.md', async () => {
  const tree = await runNgAdd(seedWorkspace(), {
    project: 'app',
    showOn: 'submit',
    errorDisplay: 'all',
    defaultErrorClass: 'text-sm text-red-600',
  });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'submit', errorDisplay: 'all', defaultErrorClass: 'text-sm text-red-600' \}\)/,
  );

  const skill = tree.readContent(SKILL_PATH);
  assert.match(
    skill,
    /display strategy `submit`, error display `all`, default error class `text-sm text-red-600`/,
  );
});

test('escapes single quotes in defaultErrorClass', async () => {
  const tree = await runNgAdd(seedWorkspace(), {
    project: 'app',
    defaultErrorClass: "error'custom",
  });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /defaultErrorClass: 'error\\'custom'/);
});

test('updates an existing provideErrorStack() call when run again', async () => {
  const firstTree = await runNgAdd(seedWorkspace(), { project: 'app', showOn: 'submit' });

  const secondTree = await runNgAdd(firstTree, {
    project: 'app',
    showOn: 'immediate',
    errorDisplay: 'all',
  });

  const config = secondTree.readContent(APP_CONFIG_PATH);
  assert.equal(config.match(/provideErrorStack\(/g)?.length, 1);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'immediate', errorDisplay: 'all', defaultErrorClass: 'ngx-error-message' \}\)/,
  );
  assert.doesNotMatch(config, /showOn: 'submit'/);

  const skill = secondTree.readContent(SKILL_PATH);
  assert.match(skill, /display strategy `immediate`/);
  assert.match(skill, /error display `all`/);
});

test('supports an empty providers array', async () => {
  const tree = new HostTree();
  tree.create(
    '/angular.json',
    JSON.stringify({
      version: 1,
      projects: {
        app: { projectType: 'application', root: 'projects/app', sourceRoot: 'projects/app/src' },
      },
    }),
  );
  tree.create(
    APP_CONFIG_PATH,
    `import { ApplicationConfig } from '@angular/core';\n\nexport const appConfig: ApplicationConfig = { providers: [] };\n`,
  );

  const result = await runNgAdd(tree, { project: 'app', showOn: 'dirty' });
  const config = result.readContent(APP_CONFIG_PATH);
  assert.match(
    config,
    /providers: \[provideErrorStack\(\{ showOn: 'dirty', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\)\]/,
  );
});

test('only configures the selected project in a multi-project workspace', async () => {
  const tree = seedWorkspace();
  tree.overwrite(
    '/angular.json',
    JSON.stringify({
      version: 1,
      projects: {
        app: { projectType: 'application', root: 'projects/app', sourceRoot: 'projects/app/src' },
        admin: {
          projectType: 'application',
          root: 'projects/admin',
          sourceRoot: 'projects/admin/src',
        },
      },
    }),
  );
  const adminConfig = '/projects/admin/src/app/app.config.ts';
  tree.create(adminConfig, APP_CONFIG);

  const result = await runNgAdd(tree, { project: 'app' });

  assert.match(result.readContent(APP_CONFIG_PATH), /provideErrorStack\(/);
  assert.equal(result.readContent(adminConfig), APP_CONFIG);
});

test('follows delegated providers imported from another file', async () => {
  const tree = seedWorkspace();
  tree.overwrite(
    APP_CONFIG_PATH,
    `import { ApplicationConfig } from '@angular/core';
import { appProviders } from './app.providers';

export const appConfig: ApplicationConfig = {
  providers: appProviders,
};
`,
  );
  tree.create(
    PROVIDERS_PATH,
    `import { provideBrowserGlobalErrorListeners } from '@angular/core';

export const appProviders = [
  provideBrowserGlobalErrorListeners(),
];
`,
  );

  const result = await runNgAdd(tree, { project: 'app', showOn: 'dirty' });

  const providers = result.readContent(PROVIDERS_PATH);
  assert.match(providers, /import \{ provideErrorStack \} from 'ngx-error-stack';/);
  assert.match(
    providers,
    /provideErrorStack\(\{ showOn: 'dirty', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\)/,
  );
  assert.doesNotMatch(result.readContent(APP_CONFIG_PATH), /provideErrorStack/);
});

test('follows delegated providers imported through a barrel index', async () => {
  const tree = seedWorkspace();
  tree.overwrite(
    APP_CONFIG_PATH,
    `import { ApplicationConfig } from '@angular/core';
import { appProviders } from './providers';

export const appConfig: ApplicationConfig = {
  providers: appProviders,
};
`,
  );
  tree.create(
    '/projects/app/src/app/providers/index.ts',
    `export const appProviders = [];\n`,
  );

  const result = await runNgAdd(tree, { project: 'app' });

  assert.match(
    result.readContent('/projects/app/src/app/providers/index.ts'),
    /provideErrorStack\(/,
  );
});

test('merges provideErrorStack into an existing ngx-error-stack import', async () => {
  const tree = seedWorkspace();
  tree.overwrite(
    APP_CONFIG_PATH,
    `import { ApplicationConfig } from '@angular/core';
import { NgxErrorFormDirective } from 'ngx-error-stack';

export const appConfig: ApplicationConfig = {
  providers: [],
};
`,
  );

  const result = await runNgAdd(tree, { project: 'app' });
  const config = result.readContent(APP_CONFIG_PATH);

  assert.match(
    config,
    /import \{ NgxErrorFormDirective, provideErrorStack \} from 'ngx-error-stack';/,
  );
  assert.equal(config.match(/from 'ngx-error-stack'/g)?.length, 1);
});

test('rejects a workspace without angular.json', async () => {
  const tree = new HostTree();
  tree.create(APP_CONFIG_PATH, APP_CONFIG);

  await assert.rejects(
    () => runNgAdd(tree, { project: 'app' }),
    /Could not find angular\.json/,
  );
});

test('rejects a missing project option', async () => {
  await assert.rejects(
    () => runNgAdd(seedWorkspace(), {}),
    /must have required property 'project'/,
  );
});

test('rejects an unknown project name', async () => {
  await assert.rejects(
    () => runNgAdd(seedWorkspace(), { project: 'missing' }),
    /Project "missing" not found in angular\.json/,
  );
});

test('rejects a project whose main.ts looks like NestJS', async () => {
  const tree = seedWorkspace();
  tree.create(
    '/projects/app/src/main.ts',
    `import { NestFactory } from '@nestjs/core';\nNestFactory.create(AppModule);\n`,
  );

  await assert.rejects(
    () => runNgAdd(tree, { project: 'app' }),
    /"app" looks like a NestJS application/,
  );
});

test('still generates SKILL.md when the project has no app.config.ts or main.ts', async () => {
  const tree = seedWorkspace();
  tree.delete(APP_CONFIG_PATH);

  const result = await runNgAdd(tree, { project: 'app' });

  assert.ok(result.exists(SKILL_PATH));
});

test('rejects Angular versions older than 21.2', async () => {
  for (const version of ['^20.3.0', '^21.0.0', '^21.1.0']) {
    const tree = seedWorkspace();
    tree.create('/package.json', JSON.stringify({ dependencies: { '@angular/core': version } }));

    await assert.rejects(
      () => runNgAdd(tree, { project: 'app' }),
      /ngx-error-stack requires Angular 21\.2 or newer/,
      `expected @angular/core ${version} to be rejected`,
    );
  }
});

test('configures Angular 21.2 and 22 workspaces with the Signal Forms entry point', async () => {
  for (const version of ['^21.2.0', '^22.0.0']) {
    const tree = seedWorkspace();
    tree.create(
      '/package.json',
      JSON.stringify({ dependencies: { '@angular/core': version, '@angular/forms': version } }),
    );

    const result = await runNgAdd(tree, { project: 'app', showOn: 'submit' });
    const config = result.readContent(APP_CONFIG_PATH);
    assert.match(
      config,
      /import \{ provideErrorStack \} from 'ngx-error-stack';/,
      `expected Signal Forms entry point for @angular/core ${version}`,
    );
    assert.doesNotMatch(config, /ngx-error-stack\/reactive/);

    const skill = result.readContent(SKILL_PATH);
    assert.match(skill, /Angular Signal Forms/);
    assert.match(skill, /\[formField\]/);
    assert.doesNotMatch(skill, /Reactive Forms/);
  }
});

function runSkill(tree, options = {}) {
  const runner = new SchematicTestRunner('ngx-error-stack', collectionPath);
  return runner.runSchematic('skill', options, tree);
}

test('skips the skill files when skill is false but still adds the npm script', async () => {
  const tree = seedWorkspace();
  tree.create('/package.json', JSON.stringify({ name: 'app', scripts: {} }));

  const result = await runNgAdd(tree, { project: 'app', skill: false });

  assert.ok(!result.exists(SKILL_PATH));
  assert.ok(!result.exists(SKILL_API_PATH));
  const pkg = JSON.parse(result.readContent('/package.json'));
  assert.equal(pkg.scripts['ngx-error-stack:skill'], 'ng generate ngx-error-stack:skill --project app');
});

test('adds the ngx-error-stack:skill npm script on ng-add', async () => {
  const tree = seedWorkspace();
  tree.create('/package.json', JSON.stringify({ name: 'app', scripts: {} }));

  const result = await runNgAdd(tree, { project: 'app' });

  const pkg = JSON.parse(result.readContent('/package.json'));
  assert.equal(pkg.scripts['ngx-error-stack:skill'], 'ng generate ngx-error-stack:skill --project app');
  assert.ok(result.exists(SKILL_PATH));
});

test('uses the nx runner for the skill script in an Nx workspace', async () => {
  const tree = seedWorkspace();
  tree.create('/package.json', JSON.stringify({ name: 'app', scripts: {} }));
  tree.create('/nx.json', '{}');

  const result = await runNgAdd(tree, { project: 'app' });

  const pkg = JSON.parse(result.readContent('/package.json'));
  assert.equal(pkg.scripts['ngx-error-stack:skill'], 'nx generate ngx-error-stack:skill --project app');
});

test('updates the skill npm script when the project changes', async () => {
  const tree = seedWorkspace();
  tree.create(
    '/package.json',
    JSON.stringify({ scripts: { 'ngx-error-stack:skill': 'ng generate ngx-error-stack:skill --project old' } }),
  );

  const result = await runNgAdd(tree, { project: 'app' });

  const pkg = JSON.parse(result.readContent('/package.json'));
  assert.equal(pkg.scripts['ngx-error-stack:skill'], 'ng generate ngx-error-stack:skill --project app');
});

test('the standalone skill schematic generates the full skill', async () => {
  const tree = await runSkill(seedWorkspace(), { project: 'app' });

  const skill = tree.readContent(SKILL_PATH);
  assert.match(skill, /name: ngx-error-stack/);
  assert.match(skill, /for project `app`/);
  assert.match(skill, /display strategy `touched-or-submit`/);

  assert.ok(tree.exists(SKILL_API_PATH));
  assert.ok(tree.exists(SKILL_A11Y_PATH));
  assert.ok(tree.exists(SKILL_I18N_PATH));
  assert.ok(tree.exists(SKILL_SUMMARY_PATH));
});

test('the standalone skill schematic reads the current configuration from app.config.ts', async () => {
  const tree = seedWorkspace();
  tree.overwrite(
    APP_CONFIG_PATH,
    `import { ApplicationConfig } from '@angular/core';
import { provideErrorStack } from 'ngx-error-stack';

export const appConfig: ApplicationConfig = {
  providers: [provideErrorStack({ showOn: 'submit', errorDisplay: 'all', defaultErrorClass: 'text-red-600' })],
};
`,
  );

  const result = await runSkill(tree, { project: 'app' });

  const skill = result.readContent(SKILL_PATH);
  assert.match(skill, /display strategy `submit`, error display `all`, default error class `text-red-600`/);
});

test('the standalone skill schematic updates an existing skill', async () => {
  const first = await runSkill(seedWorkspace(), { project: 'app' });
  const second = await runSkill(first, { project: 'app' });

  const skill = second.readContent(SKILL_PATH);
  assert.match(skill, /name: ngx-error-stack/);
  assert.equal(second.readContent(SKILL_PATH).match(/name: ngx-error-stack/g)?.length, 1);
});
