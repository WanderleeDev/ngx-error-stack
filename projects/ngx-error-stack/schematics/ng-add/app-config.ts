import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { addRootProvider } from '@schematics/angular/utility';
import * as ts from 'typescript';

/**
 * Patches the application configuration to include or update the error stack provider.
 * Uses a hybrid approach:
 * 1. Smart AST patching (updates an existing provider, inserts into array literals,
 *    and follows delegated providers such as `providers: appProviders`).
 * 2. Falls back to the official `addRootProvider` utility for standard standalone apps.
 */
export async function patchAppConfig(
  tree: Tree,
  context: SchematicContext,
  projectSourceRoot: string,
  provideCall: string,
  projectName?: string,
): Promise<boolean> {
  const mainPath = normalizePath(`${projectSourceRoot}/main.ts`);
  const appConfigPath = normalizePath(`${projectSourceRoot}/app/app.config.ts`);

  let startFile: string | null = null;
  if (tree.exists(appConfigPath)) startFile = appConfigPath;
  else if (tree.exists(mainPath)) startFile = mainPath;

  if (!startFile) {
    context.logger.warn(
      '⚠ Could not find app.config.ts or main.ts. Please add provideErrorStack() manually.',
    );
    return false;
  }

  // ── Strategy 1: Smart AST patching / updating ──────────────────────────────
  // Handles array literals, updates to an existing provider and delegated
  // providers (`providers: appProviders` imported from another file).
  if (applySmartPatch(tree, context, startFile, provideCall)) {
    return true;
  }

  // ── Strategy 2: Official addRootProvider fallback ──────────────────────────
  if (projectName) {
    try {
      const rule: Rule = addRootProvider(projectName, ({ code, external }) =>
        code`${external('provideErrorStack', 'ngx-error-stack')}(${provideCall
          .replace(/^provideErrorStack\(/, '')
          .replace(/\)$/, '')})`,
      );
      await Promise.resolve((rule as (t: Tree, ctx: SchematicContext) => unknown)(tree, context));
      const updatedContent = tree.read(startFile)?.toString() ?? '';
      if (updatedContent.includes('provideErrorStack')) return true;
    } catch (error) {
      context.logger.debug(`Standard addRootProvider failed: ${String(error)}`);
    }
  }

  context.logger.warn(`⚠ Could not automatically inject or update provider in ${startFile}.`);
  return false;
}

/**
 * Recursively follows identifiers to find where the providers array is defined
 * or where provideErrorStack is already called.
 */
function applySmartPatch(
  tree: Tree,
  context: SchematicContext,
  filePath: string,
  provideCall: string,
  targetIdentifier?: string,
  visitedFiles = new Set<string>(),
): boolean {
  if (visitedFiles.has(filePath)) return false;
  visitedFiles.add(filePath);

  const buffer = tree.read(filePath);
  if (!buffer) return false;

  const content = buffer.toString();
  const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true);

  // A. UPDATE: if provideErrorStack is already here, replace it with the new call.
  const existingCall = findProvideErrorStackCall(sourceFile);
  if (existingCall) {
    const updated =
      content.slice(0, existingCall.getStart()) + provideCall + content.slice(existingCall.getEnd());
    tree.overwrite(filePath, updated);
    ensureImport(tree, filePath, 'provideErrorStack', 'ngx-error-stack');
    return true;
  }

  // B. INJECT: if we have a targetIdentifier, look for its variable declaration.
  if (targetIdentifier) {
    const variableDeclaration = findVariableDeclaration(sourceFile, targetIdentifier);
    if (
      variableDeclaration &&
      variableDeclaration.initializer &&
      ts.isArrayLiteralExpression(variableDeclaration.initializer)
    ) {
      insertIntoArray(tree, filePath, variableDeclaration.initializer, provideCall);
      ensureImport(tree, filePath, 'provideErrorStack', 'ngx-error-stack');
      return true;
    }
  }

  // C. INJECT: look for a providers array literal: providers: [ ... ].
  const arrayLiteral = findProvidersArrayLiteral(sourceFile);
  if (arrayLiteral) {
    insertIntoArray(tree, filePath, arrayLiteral, provideCall);
    ensureImport(tree, filePath, 'provideErrorStack', 'ngx-error-stack');
    return true;
  }

  // D. DELEGATION: look for `providers: SOME_CONSTANT` and follow the import.
  const delegatedIdentifier = findProvidersIdentifier(sourceFile);
  if (delegatedIdentifier) {
    const importPath = findImportPathForIdentifier(sourceFile, delegatedIdentifier);
    if (importPath) {
      const base = resolveImportPath(filePath, importPath);
      if (base) {
        const candidates = [`${base}.ts`, `${base}/index.ts`];
        for (const candidate of candidates) {
          if (tree.exists(candidate)) {
            if (applySmartPatch(tree, context, candidate, provideCall, delegatedIdentifier, visitedFiles)) {
              return true;
            }
          }
        }
      }
    } else {
      const variableDeclaration = findVariableDeclaration(sourceFile, delegatedIdentifier);
      if (
        variableDeclaration &&
        variableDeclaration.initializer &&
        ts.isArrayLiteralExpression(variableDeclaration.initializer)
      ) {
        insertIntoArray(tree, filePath, variableDeclaration.initializer, provideCall);
        ensureImport(tree, filePath, 'provideErrorStack', 'ngx-error-stack');
        return true;
      }
    }
  }

  return false;
}

function normalizePath(value: string): string {
  const parts = value.split('/').filter((part) => part !== '' && part !== '.');
  return `/${parts.join('/')}`;
}

function resolveImportPath(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null;

  const segments = fromFile.split('/').slice(0, -1).concat(specifier.split('/'));
  const resolved: string[] = [];

  for (const segment of segments) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      resolved.pop();
      continue;
    }
    resolved.push(segment);
  }

  return `/${resolved.join('/')}`;
}

/** Generic depth-first walker. Returns the first non-null match, or null. */
function walkFirst<T>(root: ts.Node, match: (n: ts.Node) => T | null): T | null {
  let result: T | null = null;
  function visit(n: ts.Node): void {
    if (result !== null) return;
    result = match(n);
    if (result === null) ts.forEachChild(n, visit);
  }
  visit(root);
  return result;
}

function findProvideErrorStackCall(node: ts.Node): ts.CallExpression | null {
  return walkFirst(node, (n) =>
    ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'provideErrorStack'
      ? n
      : null,
  );
}

function findProvidersArrayLiteral(node: ts.Node): ts.ArrayLiteralExpression | null {
  return walkFirst(node, (n) =>
    ts.isPropertyAssignment(n) &&
    ts.isIdentifier(n.name) &&
    n.name.text === 'providers' &&
    ts.isArrayLiteralExpression(n.initializer)
      ? n.initializer
      : null,
  );
}

function findProvidersIdentifier(node: ts.Node): string | null {
  return walkFirst(node, (n) =>
    ts.isPropertyAssignment(n) &&
    ts.isIdentifier(n.name) &&
    n.name.text === 'providers' &&
    ts.isIdentifier(n.initializer)
      ? n.initializer.text
      : null,
  );
}

function findImportPathForIdentifier(sourceFile: ts.SourceFile, identifier: string): string | null {
  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      statement.importClause?.namedBindings &&
      ts.isNamedImports(statement.importClause.namedBindings)
    ) {
      if (
        statement.importClause.namedBindings.elements.some((e) => e.name.text === identifier)
      ) {
        return (statement.moduleSpecifier as ts.StringLiteral).text;
      }
    }
  }
  return null;
}

function findVariableDeclaration(
  sourceFile: ts.SourceFile,
  identifier: string,
): ts.VariableDeclaration | null {
  for (const statement of sourceFile.statements) {
    if (ts.isVariableStatement(statement)) {
      for (const decl of statement.declarationList.declarations) {
        if (ts.isIdentifier(decl.name) && decl.name.text === identifier) {
          return decl;
        }
      }
    }
  }
  return null;
}

function insertIntoArray(
  tree: Tree,
  filePath: string,
  array: ts.ArrayLiteralExpression,
  text: string,
): void {
  const content = tree.read(filePath)!.toString();
  const insertionPos =
    array.elements.length > 0
      ? array.elements[array.elements.length - 1].getEnd()
      : array.getStart() + 1;
  const prefix = array.elements.length > 0 ? ', ' : '';
  const updated = content.slice(0, insertionPos) + prefix + text + content.slice(insertionPos);
  tree.overwrite(filePath, updated);
}

function ensureImport(tree: Tree, filePath: string, symbol: string, module: string): void {
  const content = tree.read(filePath)!.toString();
  const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true);

  const importFound = sourceFile.statements.some(
    (s) =>
      ts.isImportDeclaration(s) &&
      ts.isStringLiteral(s.moduleSpecifier) &&
      s.moduleSpecifier.text === module &&
      s.importClause?.namedBindings &&
      ts.isNamedImports(s.importClause.namedBindings) &&
      s.importClause.namedBindings.elements.some((e) => e.name.text === symbol),
  );

  if (importFound) return;

  const moduleImportRegex = new RegExp(
    `import\\s*\\{([^}]*)\\}\\s*from\\s*['"]${module}['"]`,
  );
  const match = moduleImportRegex.exec(content);

  if (match) {
    const existingSymbols = match[1].trim();
    const updatedSymbols = existingSymbols ? `${existingSymbols}, ${symbol}` : symbol;
    const updated = content.replace(match[0], `import { ${updatedSymbols} } from '${module}'`);
    tree.overwrite(filePath, updated);
  } else {
    const updated = `import { ${symbol} } from '${module}';\n` + content;
    tree.overwrite(filePath, updated);
  }
}
