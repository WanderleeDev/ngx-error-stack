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
import { patchAppConfig } from './app-config';
import { NgAddErrorDisplay, NgAddShowOn, Schema } from './schema';

interface ResolvedOptions {
  showOn: NgAddShowOn;
  errorDisplay: NgAddErrorDisplay;
  defaultErrorClass: string;
}

interface WorkspaceProject {
  root?: string;
  sourceRoot?: string;
}

/**
 * `ng add ngx-error-stack`
 *
 * 1. Registers (or updates) `provideErrorStack()` in the selected project's
 *    `app.config.ts`, following delegated providers when needed.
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

    const workspaceConfig = tree.read('/angular.json');
    if (!workspaceConfig) {
      throw new SchematicsException(
        'Could not find angular.json. Are you in an Angular workspace?',
      );
    }

    let workspace: { projects?: Record<string, WorkspaceProject> };
    try {
      workspace = JSON.parse(workspaceConfig.toString()) as {
        projects?: Record<string, WorkspaceProject>;
      };
    } catch {
      throw new SchematicsException('Could not parse angular.json.');
    }

    const projectName = options.project;
    if (!projectName) {
      throw new SchematicsException(
        'No project provided. Pass --project <name> or run interactively.',
      );
    }

    const project = workspace.projects?.[projectName];
    if (!project) {
      throw new SchematicsException(`Project "${projectName}" not found in angular.json.`);
    }

    const projectRoot = project.root ?? '';
    const projectSourceRoot = (
      project.sourceRoot ?? (projectRoot ? `${projectRoot}/src` : 'src')
    ).replace(/^\/+|\/+$/g, '');

    assertAngularProject(tree, projectSourceRoot, projectName);

    const resolved: ResolvedOptions = {
      showOn: options.showOn ?? 'touched-or-submit',
      errorDisplay: options.errorDisplay ?? 'first',
      defaultErrorClass: options.defaultErrorClass ?? 'ngx-error-message',
    };

    context.logger.info('\n🛡️  ngx-error-stack — setup');
    context.logger.info(`    project: ${projectName}\n`);

    const provideCall = buildProvideCall(resolved);
    const configured = await patchAppConfig(
      tree,
      context,
      projectSourceRoot,
      provideCall,
      projectName,
    );

    if (configured) {
      context.logger.info(
        `✔ ngx-error-stack configured in ${projectName} (showOn: '${resolved.showOn}', errorDisplay: '${resolved.errorDisplay}', defaultErrorClass: '${resolved.defaultErrorClass}').`,
      );
    }

    return chain([
      mergeWith(
        apply(url('./files'), [
          applyTemplates({
            project: projectName,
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

function buildProvideCall(options: ResolvedOptions): string {
  return `provideErrorStack({ showOn: '${options.showOn}', errorDisplay: '${options.errorDisplay}', defaultErrorClass: '${escapeSingleQuotes(options.defaultErrorClass)}' })`;
}

function escapeSingleQuotes(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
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

/** True when `main.ts` looks like a NestJS bootstrap instead of an Angular entry point. */
function looksLikeNestMain(mainContent: string | null | undefined): boolean {
  if (!mainContent) return false;
  return /@nestjs\/core|NestFactory\.create/.test(mainContent);
}

/**
 * Guards the schematic against targeting a non-Angular application. When the
 * resolved project's `main.ts` is a NestJS bootstrap, stop with an actionable
 * error instead of wiring the provider into the wrong app.
 */
function assertAngularProject(tree: Tree, sourceRoot: string, projectName: string): void {
  const mainPath = `/${sourceRoot}/main.ts`.replace(/\/+/g, '/');
  if (!looksLikeNestMain(tree.read(mainPath)?.toString())) return;
  throw new SchematicsException(
    `"${projectName}" looks like a NestJS application, not an Angular app. ` +
      'Pass --project <angular-app-name> to target the Angular app.',
  );
}
