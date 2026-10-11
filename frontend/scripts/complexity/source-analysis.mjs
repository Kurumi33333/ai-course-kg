import { readFileSync } from 'node:fs'
import { extname } from 'node:path'
import {
  countMatches,
  developmentRouteFiles,
  getVueSections,
  importSpecifiers,
  legacyIconPackages,
  lineCount,
  motionIconPackage,
  relativePath,
  resolveLocalModule,
  routeFiles,
} from './shared.mjs'
import { stripCssComments } from './css-analysis.mjs'

export function analyzeSource(absolutePath) {
  const source = readFileSync(absolutePath, 'utf8')
  const extension = extname(absolutePath)
  const sections = extension === '.vue' ? getVueSections(source) : {
    script: source,
    template: '',
    styles: extension === '.css' ? source : '',
    styleImports: [],
  }

  const styleSource = stripCssComments(sections.styles)
  const scriptForImports = extension === '.css' ? '' : sections.script
  const staticImportSpecifiers = [...new Set([
    ...importSpecifiers(scriptForImports, sections.styles, true),
    ...sections.styleImports,
  ])]
  const runtimeImportSpecifiers = [...new Set([
    ...importSpecifiers(scriptForImports, sections.styles),
    ...sections.styleImports,
  ])]

  return {
    path: relativePath(absolutePath),
    extension,
    lines: lineCount(source),
    bytes: Buffer.byteLength(source),
    imports: countMatches(sections.script, /^\s*import\s/gm),
    functions: countMatches(sections.script, /\b(?:function\s+\w+|(?:const|let)\s+\w+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>|(?:const|let)\s+\w+\s*=\s*(?:async\s*)?\w+\s*=>)/g),
    watchers: countMatches(sections.script, /\b(?:watch|watchEffect|watchPostEffect|onMounted|onBeforeUnmount|onUnmounted)\s*\(/g),
    templateLines: lineCount(sections.template),
    templateComplexity: countMatches(sections.template, /\bv-(?:if|else-if|for|model|show|slot|bind|on)\b|@[-\w:.]+|:[-\w:.]+=/g),
    scriptLines: lineCount(sections.script),
    styleLines: lineCount(sections.styles),
    hasStyles: styleSource.trim().length > 0,
    isRoute: routeFiles.has(relativePath(absolutePath)),
    isDevelopmentRoute: developmentRouteFiles.has(relativePath(absolutePath)),
    important: countMatches(styleSource, /!important\b/g),
    dependencies: staticImportSpecifiers
      .map((specifier) => resolveLocalModule(absolutePath, specifier))
      .filter(Boolean)
      .map(relativePath),
    runtimeDependencies: runtimeImportSpecifiers
      .map((specifier) => resolveLocalModule(absolutePath, specifier))
      .filter(Boolean)
      .map(relativePath),
    unresolvedLocalImports: staticImportSpecifiers
      .filter((specifier) => specifier.startsWith('.') || specifier.startsWith('@/'))
      .filter((specifier) => !resolveLocalModule(absolutePath, specifier)),
    iconLibraryImports: staticImportSpecifiers
      .filter((specifier) => specifier === motionIconPackage || legacyIconPackages.has(specifier)),
  }
}

