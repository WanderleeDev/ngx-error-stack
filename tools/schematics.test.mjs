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
const SKILL_PATH = '/.agents/skills/ngx-error-stack/SKILL.md';
const APP_CONFIG_PATH = '/projects/app/src/app/app.config.ts';

const APP_CONFIG = `import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
  ],
};
`;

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

test('configures app.config.ts and generates SKILL.md with the selected strategy', async () => {
  const tree = await runNgAdd(seedWorkspace(), { showOn: 'touched' });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /import \{ provideErrorStack \} from 'ngx-error-stack';/);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'touched', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\),/,
  );
  assert.match(config, /provideBrowserGlobalErrorListeners\(\),/);

  const skill = tree.readContent(SKILL_PATH);
  assert.match(skill, /name: ngx-error-stack/);
  assert.match(skill, /display strategy `touched`, error display `first`, default error class `ngx-error-message`/);
  assert.match(skill, /Internationalization \(i18n\)/);
  assert.match(skill, /@angular\/localize/);
  assert.match(skill, /errorDisplay/);
  assert.match(skill, /visibleErrors\(\)/);
  assert.match(skill, /role="alert"/);
  assert.match(skill, /NgxErrorComponentBatchContract/);
  assert.match(skill, /container live region/);
  assert.doesNotMatch(skill, /errorLiveRegion/);
  assert.doesNotMatch(skill, /base language/);
  assert.doesNotMatch(skill, /NGX_ERROR_MESSAGES_ES/);
});

test('uses touched-or-submit defaults when no options are provided', async () => {
  const tree = await runNgAdd(seedWorkspace(), {});

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /import \{ provideErrorStack \} from 'ngx-error-stack';/);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'touched-or-submit', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\),/,
  );
  assert.doesNotMatch(config, /NGX_ERROR_MESSAGES_ES/);

  const skill = tree.readContent(SKILL_PATH);
  assert.match(skill, /display strategy `touched-or-submit`/);
  assert.match(skill, /error display `first`/);
  assert.match(skill, /default error class `ngx-error-message`/);
});

test('writes errorDisplay and defaultErrorClass options into config and SKILL.md', async () => {
  const tree = await runNgAdd(seedWorkspace(), {
    showOn: 'submit',
    errorDisplay: 'all',
    defaultErrorClass: 'text-sm text-red-600',
  });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(
    config,
    /provideErrorStack\(\{ showOn: 'submit', errorDisplay: 'all', defaultErrorClass: 'text-sm text-red-600' \}\),/,
  );

  const skill = tree.readContent(SKILL_PATH);
  assert.match(
    skill,
    /display strategy `submit`, error display `all`, default error class `text-sm text-red-600`/,
  );
});

test('escapes single quotes in defaultErrorClass', async () => {
  const tree = await runNgAdd(seedWorkspace(), { defaultErrorClass: "error'custom" });

  const config = tree.readContent(APP_CONFIG_PATH);
  assert.match(config, /defaultErrorClass: 'error\\'custom'/);
});

test('is idempotent: running it again keeps the existing app.config.ts', async () => {
  const firstTree = await runNgAdd(seedWorkspace(), { showOn: 'submit' });
  const firstConfig = firstTree.readContent(APP_CONFIG_PATH);

  const secondTree = await runNgAdd(firstTree, { showOn: 'immediate' });

  assert.equal(secondTree.readContent(APP_CONFIG_PATH), firstConfig);
  assert.equal(secondTree.readContent(APP_CONFIG_PATH).match(/provideErrorStack\(/g)?.length, 1);
  assert.match(secondTree.readContent(SKILL_PATH), /display strategy `immediate`/);
  assert.match(secondTree.readContent(SKILL_PATH), /error display `first`/);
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

  const result = await runNgAdd(tree, { showOn: 'dirty' });
  const config = result.readContent(APP_CONFIG_PATH);
  assert.match(
    config,
    /providers: \[\n\s+provideErrorStack\(\{ showOn: 'dirty', errorDisplay: 'first', defaultErrorClass: 'ngx-error-message' \}\),\n\]/,
  );
});

test('falls back to scanning the tree for Nx-like workspaces without angular.json', async () => {
  const tree = new HostTree();
  tree.create('/apps/web/src/app/app.config.ts', APP_CONFIG);

  const result = await runNgAdd(tree, { showOn: 'touched-or-submit' });

  assert.match(result.readContent('/apps/web/src/app/app.config.ts'), /provideErrorStack\(/);
  assert.ok(result.exists(SKILL_PATH));
});

test('still generates SKILL.md when no app.config.ts exists', async () => {
  const tree = new HostTree();

  const result = await runNgAdd(tree, {});

  assert.ok(result.exists(SKILL_PATH));
  assert.deepEqual(result.files, [SKILL_PATH]);
});

test('rejects Angular versions older than 21.2', async () => {
  for (const version of ['^20.3.0', '^21.0.0', '^21.1.0']) {
    const tree = seedWorkspace();
    tree.create('/package.json', JSON.stringify({ dependencies: { '@angular/core': version } }));

    await assert.rejects(
      () => runNgAdd(tree, {}),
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

    const result = await runNgAdd(tree, { showOn: 'submit' });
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
