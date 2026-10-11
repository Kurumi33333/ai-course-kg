import { existsSync } from 'node:fs'
import { sourceRoot, relativePath, routeFiles, motionIconAdapterPath, walk } from './complexity/shared.mjs'
import { analyzeSource } from './complexity/source-analysis.mjs'
import { analyzeCss, checkImportantRegistry } from './complexity/css-analysis.mjs'
import { buildStaticDependencyGraph } from './complexity/dependency-graph.mjs'

const jsonOutput = process.argv.includes('--json')
const shouldCheckImportantRegistry = process.argv.includes('--check-important-registry')

function formatCssLocations(locations = []) {
  const visible = locations.slice(0, 5).join(', ')
  const remaining = locations.length - 5
  return locations.length > 5 ? `${visible}, +${remaining} more` : visible
}

function buildReport() {
  const files = walk(sourceRoot).map(analyzeSource)
  const vueFiles = files.filter((item) => item.extension === '.vue')
  const routeFilesInReport = files.filter((item) => item.isRoute)
  const developmentRouteFilesInReport = files.filter((item) => item.isDevelopmentRoute)
  const largeRoutes = routeFilesInReport
    .filter((item) => item.lines > 300)
    .sort((left, right) => right.lines - left.lines)
  const largeComponents = vueFiles
    .filter((item) => !item.isRoute && !item.isDevelopmentRoute && item.lines > 250)
    .sort((left, right) => right.lines - left.lines)
  const totals = files.reduce((result, item) => ({
    files: result.files + 1,
    lines: result.lines + item.lines,
    bytes: result.bytes + item.bytes,
  }), { files: 0, lines: 0, bytes: 0 })

  return {
    generatedAt: new Date().toISOString(),
    sourceRoot: relativePath(sourceRoot),
    routes: [...routeFiles].sort(),
    developmentRoutes: developmentRouteFilesInReport.map((item) => item.path).sort(),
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

if (process.argv.includes('--check-architecture')) {
  const graph = report.staticDependencyGraph
  const problems = [
    ...graph.cycles.map((cycle) => `circular dependency: ${cycle.join(' -> ')}`),
    ...graph.orphanCandidates.map((path) => `unreachable production module: ${path}`),
    ...graph.unresolvedLocalImports.map(({ from, specifier }) => `unresolved import: ${from} -> ${specifier}`),
    ...graph.layerBoundaryViolations.map(({ source, dependency }) => (
      `forbidden layer dependency: ${source} -> ${dependency}`
    )),
    ...graph.iconLibraryBoundaryViolations.map(({ from, specifier }) => (
      `icon library must be accessed through ${motionIconAdapterPath}: ${from} -> ${specifier}`
    )),
    ...graph.apiClientBoundaryViolations.map(({ source, dependency }) => (
      `API client must be accessed through src/api/request.ts: ${source} -> ${dependency}`
    )),
    ...graph.routeLiteralViolations.map(({ path, line, literal }) => (
      `hardcoded app route: ${path}:${line} -> ${literal}`
    )),
    ...report.css.breakpointViolations.map(({ path, line, query, reason }) => (
      `${reason}: ${path}:${line} -> ${query}`
    )),
  ]
  if (problems.length) {
    console.error(`Frontend architecture check failed (${problems.length} issue(s)):`)
    for (const problem of problems) console.error(`- ${problem}`)
    process.exitCode = 1
  } else {
    console.log('Frontend architecture check passed: no cycles, unresolved local imports, orphan production modules, forbidden layer dependencies, API client boundary violations, icon-library boundary violations, hardcoded app routes, or viewport breakpoints outside the canonical token file.')
  }
} else if (shouldCheckImportantRegistry) {
  const problems = checkImportantRegistry(report)
  if (problems.length) {
    console.error('CSS !important registry is out of sync:')
    for (const problem of problems) console.error(`- ${problem}`)
    process.exitCode = 1
  } else {
    console.log(`CSS !important registry is current (${report.css.importantByFile.length} files, ${report.css.important} declarations).`)
  }
} else if (jsonOutput) {
  console.log(JSON.stringify(report, null, 2))
} else {
  console.log(`Frontend complexity report (${report.generatedAt})`)
  console.log(`Source: ${report.sourceRoot}`)
  console.log(`Files: ${report.totals.files}; lines: ${report.totals.lines}; bytes: ${report.totals.bytes}`)
  console.log(`CSS: ${report.css.files.join(', ')}`)
  console.log(`CSS declarations: ${report.css.declarations}; tokens: ${report.css.tokenDeclarations}; !important: ${report.css.important}; hex/RGB values outside tokens: ${report.css.hexRgbLiteralsOutsideTokens}; token-defined hex/RGB values: ${report.css.tokenHexRgbLiterals}`)
  console.log(`CSS rules: ${report.css.rules}; media queries: ${report.css.mediaQueries}; keyframes: ${report.css.keyframes}`)
  printList('Routes over 300 lines', report.largeRoutes)
  printList('Components over 250 lines', report.largeComponents)
  printList('Top files', report.topFiles)
  console.log(`\nStatic dependency graph: ${report.staticDependencyGraph.localEdges} local edges; ${report.staticDependencyGraph.productionReachableModules} production-reachable modules; ${report.staticDependencyGraph.developmentOnlyModules.length} development-only modules; ${report.staticDependencyGraph.cycles.length} circular groups; ${report.staticDependencyGraph.layerBoundaryViolations.length} forbidden layer dependencies`)
  for (const cycle of report.staticDependencyGraph.cycles) console.log(`- ${cycle.join(' -> ')}`)
  console.log(`Route components: ${report.routes.join(', ')}`)
  console.log(`Development-only route components: ${report.developmentRoutes.join(', ') || 'none'}`)
  console.log('Unreachable production candidates')
  for (const path of report.staticDependencyGraph.orphanCandidates) console.log(`- ${path}`)
  console.log(`Protected/unreachable modules excluded from deletion candidates: ${report.staticDependencyGraph.excludedOrphanCandidates.length}`)
  for (const item of report.staticDependencyGraph.excludedOrphanCandidateReasons) {
    console.log(`- ${item.reason}: ${item.count}; examples: ${item.examples.join(', ')}`)
  }
  if (report.staticDependencyGraph.unresolvedLocalImports.length) {
    console.log('Unresolved local imports')
    for (const item of report.staticDependencyGraph.unresolvedLocalImports) console.log(`- ${item.from} -> ${item.specifier}`)
  }
  console.log('\nSelector occurrence hotspots (responsive variants may repeat; this is not a duplicate-declaration check)')
  for (const item of report.css.duplicateSelectors) {
    console.log(`- ${item.count}x ${item.selector} (${formatCssLocations(item.locations)})`)
  }
  console.log('\nRepeated custom-property declarations (theme and responsive overrides may be intentional)')
  for (const item of report.css.duplicateTokens) {
    console.log(`- ${item.count}x ${item.token} (${formatCssLocations(item.locations)})`)
  }
  console.log('\nHigh-specificity selector estimates')
  for (const item of report.css.highSpecificitySelectors) {
    console.log(`- ${item.score} (${item.ids},${item.classes},${item.elements}) ${item.selector} (${formatCssLocations(item.locations)})`)
  }
}

if (!existsSync(sourceRoot)) process.exitCode = 1
