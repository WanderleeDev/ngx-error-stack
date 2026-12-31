import {
  MergeStrategy,
  Rule,
  SchematicContext,
  SchematicsException,
  Tree,
  apply,
  applyTemplates,
  chain,
  mergeWith,
  move,
  url,
} from '@angular-devkit/schematics';
import { NgAddErrorDisplay, NgAddShowOn, Schema } from './schema';

interface ResolvedOptions {
  showOn: NgAddShowOn;
  errorDisplay: NgAddErrorDisplay;
  defaultErrorClass: string;
}

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.angular',
  '.nx',
  'coverage',
  'out-tsc',
  'tmp',
]);

/**
 * `ng add ngx-error-stack`
 *
 * 1. Registers `provideErrorStack()` in every `app.config.ts` found in the workspace.
 * 2. Generates `.agents/skills/ngx-error-stack/SKILL.md` with the configured defaults.
 */
export function ngAdd(options: Schema): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const angularVersion = readAngularVersion(tree);
    if (angularVersion && !supportsSignalForms(angularVersion)) {
      throw new SchematicsException(
        `ngx-error-stack requires Angular 21.2 or newer (detected ${angularVersion.major}.${angularVersion.minor}).`,
      );
    }

    const resolved: ResolvedOptions = {
      showOn: options.showOn ?? 'touched-or-submit',
      errorDisplay: options.errorDisplay ?? 'first',
      defaultErrorClass: options.defaultErrorClass ?? 'ngx-error-message',
    };

    const configPaths = findAppConfigFiles(tree);
    let configuredCount = 0;

    if (configPaths.length === 0) {
      context.logger.warn(
        'No app.config.ts file was found in this workspace. ' +
          'Register provideErrorStack() in your application config manually.',
      );
    }

    for (const configPath of configPaths) {
      const source = tree.readText(configPath);

      if (source.includes('provideErrorStack')) {
        context.logger.info(
          `provideErrorStack() is already configured in ${configPath}. Leaving it unchanged.`,
        );
        continue;
      }

      const updated = addProvideErrorStack(source, resolved);
      if (!updated) {
        context.logger.warn(
          `Could not find a "providers" array in ${configPath}. ` +
            'Add provideErrorStack() manually.',
        );
        continue;
      }

      tree.overwrite(configPath, updated);
      configuredCount++;
      context.logger.info(`✔ Added provideErrorStack() to ${configPath}`);
    }

    if (configuredCount > 0) {
      context.logger.info(
        `✔ ngx-error-stack configured (showOn: '${resolved.showOn}', errorDisplay: '${resolved.errorDisplay}', defaultErrorClass: '${resolved.defaultErrorClass}').`,
      );
    }

    return chain([
      mergeWith(
        apply(url('./files'), [
          applyTemplates({
            showOn: resolved.showOn,
            errorDisplay: resolved.errorDisplay,
            defaultErrorClass: resolved.defaultErrorClass,
          }),
          move('.'),
        ]),
        MergeStrategy.Overwrite,
      ),
    ]);
  };
}

interface AngularVersion {
  major: number;
  minor: number;
}

function readAngularVersion(tree: Tree): AngularVersion | null {
  if (!tree.exists('/package.json')) return null;

  try {
    const pkg = JSON.parse(tree.readText('/package.json')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const coreVersion =
      pkg.dependencies?.['@angular/core'] ?? pkg.devDependencies?.['@angular/core'];
    const match = coreVersion ? /(\d+)(?:\.(\d+))?/.exec(coreVersion) : null;
    if (!match) return null;

    return { major: Number(match[1]), minor: Number(match[2] ?? 0) };
  } catch {
    // Malformed package.json: treat the version as unknown.
    return null;
  }
}

function supportsSignalForms(version: AngularVersion): boolean {
  // Signal Forms live in @angular/forms/signals (Angular 21.1+), but FormRoot
  // and the `submission` option used by the generated docs require Angular 21.2+.
  return version.major > 21 || (version.major === 21 && version.minor >= 2);
}

function findAppConfigFiles(tree: Tree): string[] {
  const found = new Set<string>();

  if (tree.exists('/angular.json')) {
    try {
      const workspace = JSON.parse(tree.readText('/angular.json')) as {
        projects?: Record<string, { projectType?: string; root?: string; sourceRoot?: string }>;
      };

      for (const project of Object.values(workspace.projects ?? {})) {
        if (project.projectType && project.projectType !== 'application') continue;

        const sourceRoot = (
          project.sourceRoot ?? (project.root ? `${project.root}/src` : '')
        ).replace(/^\/+|\/+$/g, '');
        if (!sourceRoot) continue;

        const candidate = `/${sourceRoot}/app/app.config.ts`;
        if (tree.exists(candidate)) found.add(candidate);
      }
    } catch {
      // Malformed angular.json: fall back to scanning the tree.
    }
  }

  if (found.size > 0) return [...found];

  // Fallback for Nx workspaces or custom layouts: walk the tree skipping heavy folders.
  const walk = (dir: string): void => {
    const entry = tree.getDir(dir);

    for (const file of entry.subfiles) {
      if (file === 'app.config.ts') {
        found.add(dir === '/' ? '/app.config.ts' : `${dir}/${file}`);
      }
    }

    for (const subdir of entry.subdirs) {
      if (IGNORED_DIRS.has(subdir)) continue;
      walk(dir === '/' ? `/${subdir}` : `${dir}/${subdir}`);
    }
  };
  walk('/');

  return [...found];
}

function addProvideErrorStack(source: string, options: ResolvedOptions): string | null {
  const providersMatch = /providers\s*:\s*\[/.exec(source);
  if (!providersMatch) return null;

  const importLine = `import { provideErrorStack } from 'ngx-error-stack';`;
  const withProvider = insertProvider(
    source,
    providersMatch,
    `provideErrorStack({ showOn: '${options.showOn}', errorDisplay: '${options.errorDisplay}', defaultErrorClass: '${escapeSingleQuotes(options.defaultErrorClass)}' })`,
  );
  return insertImport(withProvider, importLine);
}

function insertProvider(source: string, match: RegExpExecArray, providerCall: string): string {
  const openBracketEnd = match.index + match[0].length;
  const lineStart = source.lastIndexOf('\n', match.index) + 1;
  const baseIndent = /^[ \t]*/.exec(source.slice(lineStart))?.[0] ?? '';
  const rest = source.slice(openBracketEnd);

  // Empty array: `providers: []` or `providers: [ ]`
  const emptyMatch = /^[ \t]*\]/.exec(rest);
  if (emptyMatch) {
    const itemIndent = `${baseIndent}  `;
    const replacement = `\n${itemIndent}${providerCall},\n${baseIndent}]`;
    return source.slice(0, openBracketEnd) + replacement + rest.slice(emptyMatch[0].length);
  }

  const firstItemIndent = /^\s*\n([ \t]+)\S/.exec(rest)?.[1] ?? `${baseIndent}  `;
  const replacement = `\n${firstItemIndent}${providerCall},`;
  return source.slice(0, openBracketEnd) + replacement + rest;
}

function insertImport(source: string, importLine: string): string {
  const importRegex = /^import\s+(?:[^'"]*?\sfrom\s+)?['"][^'"]+['"];?[ \t]*$/gm;

  let lastImportEnd = -1;
  let match: RegExpExecArray | null;
  while ((match = importRegex.exec(source)) !== null) {
    lastImportEnd = match.index + match[0].length;
  }

  if (lastImportEnd === -1) {
    return `${importLine}\n\n${source}`;
  }

  return `${source.slice(0, lastImportEnd)}\n${importLine}${source.slice(lastImportEnd)}`;
}

function escapeSingleQuotes(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
