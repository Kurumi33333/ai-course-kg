import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const scriptDirectory = fileURLToPath(new URL('../', import.meta.url))
export const sourceRoot = join(scriptDirectory, '..', 'src')
export const motionIconPackage = '@respeak/lucide-motion-vue'
export const legacyIconPackages = new Set(['@tabler/icons-vue', '@lucide/vue'])
export const motionIconAdapterPath = 'src/components/icons/lucide-motion-adapter.ts'
const includedExtensions = new Set(['.vue', '.ts', '.css'])
const ignoredDirectoryNames = new Set(['node_modules', 'dist', 'coverage', '.vite'])
export function walk(directory) {
  const files = []

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectoryNames.has(entry.name)) continue

    const absolutePath = join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...walk(absolutePath))
      continue
    }

    if (includedExtensions.has(extname(entry.name))) files.push(absolutePath)
  }

  return files
}

export function lineCount(source) {
  return source.length === 0 ? 0 : source.split(/\r?\n/).length
}

export function relativePath(absolutePath) {
  return relative(join(sourceRoot, '..'), absolutePath).split(sep).join('/')
}

export function resolveLocalModule(fromPath, specifier) {
  const modulePath = specifier.split(/[?#]/, 1)[0]
  const basePath = modulePath.startsWith('@/')
    ? join(sourceRoot, modulePath.slice(2))
    : modulePath.startsWith('.')
      ? join(dirname(fromPath), modulePath)
      : null
  if (!basePath) return null

  const candidates = [
    basePath,
    `${basePath}.vue`,
    `${basePath}.ts`,
    `${basePath}.css`,
    join(basePath, 'index.ts'),
    join(basePath, 'index.vue'),
    join(basePath, 'index.css'),
  ]
  return candidates.find((candidate) => statSafe(candidate)?.isFile()) ?? null
}

export function statSafe(path) {
  try {
    return statSync(path)
  } catch {
    return null
  }
}

export function importSpecifiers(scriptSource, styleSource = '', includeTypeOnly = false) {
  const specifiers = new Set()

  function addImport(declaration) {
    const clause = declaration.importClause
    if (!includeTypeOnly && clause?.isTypeOnly) return

    const namedBindings = clause?.namedBindings
    if (
      !includeTypeOnly
      && !clause?.name
      && namedBindings
      && ts.isNamedImports(namedBindings)
      && namedBindings.elements.length > 0
      && namedBindings.elements.every((element) => element.isTypeOnly)
    ) return

    if (ts.isStringLiteralLike(declaration.moduleSpecifier)) {
      specifiers.add(declaration.moduleSpecifier.text)
    }
  }

  function visitDynamicImport(node) {
    if (
      ts.isCallExpression(node)
      && node.expression.kind === ts.SyntaxKind.ImportKeyword
      && node.arguments.length === 1
      && ts.isStringLiteralLike(node.arguments[0])
    ) specifiers.add(node.arguments[0].text)
    ts.forEachChild(node, visitDynamicImport)
  }

  const sourceFile = ts.createSourceFile('dependency-scan.ts', scriptSource, ts.ScriptTarget.Latest, true)
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement)) addImport(statement)
    else if (
      ts.isExportDeclaration(statement)
      && (includeTypeOnly || !statement.isTypeOnly)
      && statement.moduleSpecifier
      && ts.isStringLiteralLike(statement.moduleSpecifier)
    ) {
      const exportClause = statement.exportClause
      if (
        !includeTypeOnly
        && exportClause
        && ts.isNamedExports(exportClause)
        && exportClause.elements.length > 0
        && exportClause.elements.every((element) => element.isTypeOnly)
      ) continue
      specifiers.add(statement.moduleSpecifier.text)
    }
  }
  visitDynamicImport(sourceFile)

  for (const match of styleSource.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g)) {
    specifiers.add(match[1])
  }

  return [...specifiers]
}

export function dynamicImportSpecifiers(source) {
  return [...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)]
    .map((match) => match[1])
}

export function countMatches(source, pattern) {
  return [...source.matchAll(pattern)].length
}

export function getVueSections(source) {
  const script = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .join('\n')
  const template = source.match(/<template\b[^>]*>([\s\S]*?)<\/template>/i)?.[1] ?? ''
  const styles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1])
    .join('\n')
  const styleImports = [...source.matchAll(/<style\b[^>]*>/gi)]
    .map((match) => match[0].match(/\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i))
    .map((match) => match?.[1] ?? match?.[2] ?? match?.[3])
    .filter((specifier) => Boolean(specifier))

  return { script, template, styles, styleImports }
}

const routerSource = readFileSync(join(sourceRoot, 'router', 'index.ts'), 'utf8')
const resolveRouterImport = (specifier) => resolveLocalModule(join(sourceRoot, 'router', 'index.ts'), specifier)
const developmentRouteSpecifiers = [...routerSource.matchAll(
  /\.\.\.\s*\(\s*import\.meta\.env\.DEV\s*\?\s*\[([\s\S]*?)\]\s*:\s*\[\]\s*\)/g,
)].flatMap((match) => dynamicImportSpecifiers(match[1]))
export const developmentRouteFiles = new Set(developmentRouteSpecifiers
  .map(resolveRouterImport)
  .filter(Boolean)
  .map(relativePath))
const allRouteFiles = new Set(dynamicImportSpecifiers(routerSource)
  .map(resolveRouterImport)
  .filter(Boolean)
  .map(relativePath))
export const routeFiles = new Set([...allRouteFiles]
  .filter((path) => !developmentRouteFiles.has(path)))
