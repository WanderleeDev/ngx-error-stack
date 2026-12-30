import { appendFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = resolve(root, 'projects/ngx-error-stack/schematics');
const distDir = resolve(root, 'dist/ngx-error-stack/schematics');

const assets = [
  'collection.json',
  'ng-add/schema.json',
  'ng-add/files/.agents/skills/ngx-error-stack/SKILL.md.template',
];

for (const asset of assets) {
  const target = resolve(distDir, asset);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(resolve(sourceDir, asset), target);
}

// The published package is ESM ("type": "module"), but schematics are loaded
// through CommonJS require(). Scoping this folder to CommonJS keeps both working.
writeFileSync(
  resolve(distDir, 'package.json'),
  `${JSON.stringify({ type: 'commonjs' }, null, 2)}\n`,
);

// ng-packagr's .npmignore excludes every nested package.json, so re-include ours.
const npmIgnorePath = resolve(root, 'dist/ngx-error-stack/.npmignore');
if (!readFileSync(npmIgnorePath, 'utf8').includes('!schematics/package.json')) {
  appendFileSync(npmIgnorePath, '\n!schematics/package.json\n');
}

console.log(`Copied ${assets.length} schematic assets to dist/ngx-error-stack/schematics`);
