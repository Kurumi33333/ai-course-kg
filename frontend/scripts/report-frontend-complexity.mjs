/* global Buffer, URL, console, process */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = fileURLToPath(new URL('.', import.meta.url))
const sourceRoot = join(scriptDirectory, '..', 'src')
const jsonOutput = process.argv.includes('--json')

const includedExtensions = new Set(['.vue', '.ts', '.css'])
const ignoredDirectoryNames = new Set(['node_modules', 'dist', 'coverage', '.vite'])
const routeFiles = new Set([
  'src/pages/DashboardPage.vue',
  'src/pages/CourseManagementPage.vue',
  'src/pages/CourseDetailPage.vue',
  'src/pages/ReviewPage.vue',
  'src/pages/GraphPage.vue',
  'src/pages/LearningPathPage.vue',
  'src/pages/NodeDetailPage.vue',
  'src/pages/SearchPage.vue',
  'src/pages/ProfilePage.vue',
  'src/pages/UsersPage.vue',
])

function walk(directory) {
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

function lineCount(source) {
  return source.length === 0 ? 0 : source.split(/\r?\n/).length
}

function relativePath(absolutePath) {
  return relative(join(sourceRoot, '..'), absolutePath).split(sep).join('/')
}

function resolveLocalModule(fromPath, specifier) {
  const basePath = specifier.startsWith('@/')
    ? join(sourceRoot, specifier.slice(2))
    : specifier.startsWith('.')
      ? join(dirname(fromPath), specifier)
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

function statSafe(path) {
  try {
    return statSync(path)
  } catch {
    return null
  }
}

function importSpecifiers(source) {
  const specifiers = new Set()
  const patterns = [
    /\bimport\s*(?:\(\s*)?["']([^"']+)["']/g,
    /\bfrom\s*["']([^"']+)["']/g,
  ]
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.add(match[1])
  }
  return [...specifiers]
}

function countMatches(source, pattern) {
  return [...source.matchAll(pattern)].length
}

function selectorSpecificity(selector) {
  const normalized = selector
    .replace(/:where\([^)]*\)/g, '')
    .replace(/::[\w-]+/g, '')
  const ids = countMatches(normalized, /#[\w-]+/g)
  const classes = countMatches(normalized, /\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g)
  const elements = countMatches(
    normalized
      .replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g, ' '),
    /(?:^|[\s>+~])([a-z][\w-]*)/gi,
  )
  return { ids, classes, elements, score: ids * 100 + classes * 10 + elements }
}

function getVueSections(source) {
  const script = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1])
    .join('\n')
  const template = source.match(/<template\b[^>]*>([\s\S]*?)<\/template>/i)?.[1] ?? ''
  const styles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1])
    .join('\n')

  return { script, template, styles }
}

function analyzeSource(absolutePath) {
  const source = readFileSync(absolutePath, 'utf8')
  const extension = extname(absolutePath)
  const sections = extension === '.vue' ? getVueSections(source) : {
    script: source,
    template: '',
    styles: extension === '.css' ? source : '',
  }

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
    isRoute: routeFiles.has(relativePath(absolutePath)),
    important: countMatches(sections.styles, /!important\b/g),
    hardCodedColors: countMatches(sections.script + '\n' + sections.styles, /#[0-9a-f]{3,8}\b|\brgba?\(/gi),
    dependencies: importSpecifiers(source)
      .map((specifier) => resolveLocalModule(absolutePath, specifier))
      .filter(Boolean)
      .map(relativePath),
    unresolvedLocalImports: importSpecifiers(source)
      .filter((specifier) => specifier.startsWith('.') || specifier.startsWith('@/'))
      .filter((specifier) => !resolveLocalModule(absolutePath, specifier)),
  }
}

function analyzeCss(files) {
  const selectorCounts = new Map()
  const selectorSpecificities = new Map()
  const tokenCounts = new Map()
  let important = 0
  let hardCodedColors = 0
  let declarations = 0
  let rules = 0
  let mediaQueries = 0
  let keyframes = 0
  let tokenDeclarations = 0

  for (const file of files.filter((item) => item.extension === '.css')) {
    const source = readFileSync(join(sourceRoot, '..', file.path.replaceAll('/', sep)), 'utf8')
    important += countMatches(source, /!important\b/g)
    hardCodedColors += countMatches(source, /#[0-9a-f]{3,8}\b|\brgba?\(/gi)
    mediaQueries += countMatches(source, /@media\b/g)
    keyframes += countMatches(source, /@keyframes\b/g)
    const tokenMatches = [...source.matchAll(/(--[a-z0-9-]+)\s*:/gi)]
    tokenDeclarations += tokenMatches.length
    for (const match of tokenMatches) tokenCounts.set(match[1], (tokenCounts.get(match[1]) ?? 0) + 1)
    declarations += countMatches(source, /:[^;{}]+;/g)

    for (const match of source.matchAll(/([^{}]+)\{/g)) {
      const selector = match[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' ')
      if (!selector || selector.startsWith('@')) continue
      rules += 1
      selectorCounts.set(selector, (selectorCounts.get(selector) ?? 0) + 1)
      selectorSpecificities.set(selector, selectorSpecificity(selector))
    }
  }

  const duplicateSelectors = [...selectorCounts.entries()]
    .filter(([, count]) => count > 1)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 25)
    .map(([selector, count]) => ({ selector, count }))

  const duplicateTokens = [...tokenCounts.entries()]
    .filter(([, count]) => count > 1)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 50)
    .map(([token, count]) => ({ token, count }))
  const highSpecificitySelectors = [...selectorSpecificities.entries()]
    .filter(([, specificity]) => specificity.score >= 30)
    .sort((left, right) => right[1].score - left[1].score)
    .slice(0, 25)
    .map(([selector, specificity]) => ({ selector, ...specificity }))

  return {
    files: files.filter((item) => item.extension === '.css').map((item) => item.path),
    important,
    hardCodedColors,
    mediaQueries,
    keyframes,
    tokenDeclarations,
    declarations,
    rules,
    duplicateSelectors,
    duplicateTokens,
    highSpecificitySelectors,
  }
}

function isOrphanCheckExcluded(path) {
  const normalized = path.toLowerCase()
  return normalized.includes('__tests__/')
    || normalized.includes('.spec.')
    || normalized.includes('.test.')
    || normalized.includes('/fixtures/')
    || normalized.includes('/reference/')
    || normalized.includes('/dev/')
    || normalized.includes('/components/ui/')
    || normalized.includes('/styles/')
    || normalized.endsWith('/style.css')
    || normalized.endsWith('/test/setup.ts')
    || normalized.endsWith('/componentstatespage.vue')
}

function buildStaticDependencyGraph(files) {
  const byPath = new Map(files.map((item) => [item.path, item]))
  const entryPoints = ['src/main.ts', ...routeFiles]
    .filter((path) => byPath.has(path))
  const reachable = new Set(entryPoints)
  const queue = [...entryPoints]
  while (queue.length) {
    const current = byPath.get(queue.shift())
    for (const dependency of current?.dependencies ?? []) {
      if (reachable.has(dependency)) continue
      reachable.add(dependency)
      queue.push(dependency)
    }
  }

  const localEdges = files.reduce((total, item) => total + item.dependencies.length, 0)
  const excludedOrphanCandidates = files
    .filter((item) => !reachable.has(item.path) && isOrphanCheckExcluded(item.path))
    .map((item) => item.path)
    .sort()
  const orphanCandidates = files
    .filter((item) => !reachable.has(item.path) && !isOrphanCheckExcluded(item.path))
    .map((item) => item.path)
    .sort()

  return {
    entryPoints,
    localEdges,
    reachableModules: reachable.size,
    unresolvedLocalImports: files.flatMap((item) => item.unresolvedLocalImports.map((specifier) => ({ from: item.path, specifier }))),
    orphanCandidates,
    excludedOrphanCandidates,
    modules: Object.fromEntries(files.map((item) => [item.path, item.dependencies])),
  }
}

function buildReport() {
  const files = walk(sourceRoot).map(analyzeSource)
  const vueFiles = files.filter((item) => item.extension === '.vue')
  const routeFilesInReport = files.filter((item) => item.isRoute)
  const largeRoutes = routeFilesInReport
    .filter((item) => item.lines > 300)
    .sort((left, right) => right.lines - left.lines)
  const largeComponents = vueFiles
    .filter((item) => !item.isRoute && item.lines > 250)
    .sort((left, right) => right.lines - left.lines)
  const totals = files.reduce((result, item) => ({
    files: result.files + 1,
    lines: result.lines + item.lines,
    bytes: result.bytes + item.bytes,
  }), { files: 0, lines: 0, bytes: 0 })

  return {
    generatedAt: new Date().toISOString(),
    sourceRoot: relativePath(sourceRoot),
    totals,
    css: analyzeCss(files),
    largeRoutes,
    largeComponents,
    topFiles: [...files].sort((left, right) => right.lines - left.lines).slice(0, 25),
    staticDependencyGraph: buildStaticDependencyGraph(files),
  }
}

function printList(title, entries) {
  console.log(`\n${title}`)
  for (const entry of entries) {
    console.log(`- ${entry.path}: ${entry.lines} lines (${entry.bytes} bytes)`)
  }
}

const report = buildReport()

if (jsonOutput) {
  console.log(JSON.stringify(report, null, 2))
} else {
  console.log(`Frontend complexity report (${report.generatedAt})`)
  console.log(`Source: ${report.sourceRoot}`)
  console.log(`Files: ${report.totals.files}; lines: ${report.totals.lines}; bytes: ${report.totals.bytes}`)
  console.log(`CSS: ${report.css.files.join(', ')}`)
  console.log(`CSS declarations: ${report.css.declarations}; tokens: ${report.css.tokenDeclarations}; !important: ${report.css.important}; hard-coded colors: ${report.css.hardCodedColors}`)
  console.log(`CSS rules: ${report.css.rules}; media queries: ${report.css.mediaQueries}; keyframes: ${report.css.keyframes}`)
  printList('Routes over 300 lines', report.largeRoutes)
  printList('Components over 250 lines', report.largeComponents)
  printList('Top files', report.topFiles)
  console.log(`\nStatic dependency graph: ${report.staticDependencyGraph.localEdges} local edges; ${report.staticDependencyGraph.reachableModules} reachable modules`)
  console.log(`Route entries: ${report.staticDependencyGraph.entryPoints.filter((path) => path !== 'src/main.ts').join(', ')}`)
  console.log('Unreachable production candidates')
  for (const path of report.staticDependencyGraph.orphanCandidates) console.log(`- ${path}`)
  console.log(`Protected/unreachable modules excluded from deletion candidates: ${report.staticDependencyGraph.excludedOrphanCandidates.length}`)
  if (report.staticDependencyGraph.unresolvedLocalImports.length) {
    console.log('Unresolved local imports')
    for (const item of report.staticDependencyGraph.unresolvedLocalImports) console.log(`- ${item.from} -> ${item.specifier}`)
  }
  console.log('\nRepeated CSS selectors')
  for (const item of report.css.duplicateSelectors) console.log(`- ${item.count}x ${item.selector}`)
  console.log('\nRepeated CSS tokens')
  for (const item of report.css.duplicateTokens) console.log(`- ${item.count}x ${item.token}`)
  console.log('\nHigh-specificity selectors')
  for (const item of report.css.highSpecificitySelectors) console.log(`- ${item.score} (${item.ids},${item.classes},${item.elements}) ${item.selector}`)
}

if (!existsSync(sourceRoot)) process.exitCode = 1
