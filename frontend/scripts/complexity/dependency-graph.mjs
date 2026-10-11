import { readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import {
  developmentRouteFiles,
  sourceRoot,
  legacyIconPackages,
  motionIconAdapterPath,
} from './shared.mjs'

function getOrphanCheckExclusionReason(path) {
  const normalized = path.toLowerCase()
  if (
    normalized.includes('__tests__/')
    || normalized.includes('.spec.')
    || normalized.includes('.test.')
    || normalized.endsWith('/test/setup.ts')
  ) return 'test'
  if (normalized.includes('/fixtures/')) return 'fixture'
  if (normalized.includes('/reference/')) return 'reference'
  if (normalized.includes('/dev/')) return 'development'
  if (normalized.endsWith('/componentstatespage.vue')) return 'development-page'
  return null
}

function findDependencyCycles(modules) {
  let nextIndex = 0
  const indices = new Map()
  const lowLinks = new Map()
  const stack = []
  const onStack = new Set()
  const cycles = []

  function visit(path) {
    indices.set(path, nextIndex)
    lowLinks.set(path, nextIndex)
    nextIndex += 1
    stack.push(path)
    onStack.add(path)

    for (const dependency of modules[path] ?? []) {
      if (!(dependency in modules)) continue
      if (!indices.has(dependency)) {
        visit(dependency)
        lowLinks.set(path, Math.min(lowLinks.get(path), lowLinks.get(dependency)))
      } else if (onStack.has(dependency)) {
        lowLinks.set(path, Math.min(lowLinks.get(path), indices.get(dependency)))
      }
    }

    if (lowLinks.get(path) !== indices.get(path)) return

    const component = []
    let member
    do {
      member = stack.pop()
      onStack.delete(member)
      component.push(member)
    } while (member !== path)

    if (component.length > 1 || (modules[path] ?? []).includes(path)) {
      cycles.push(component.sort())
    }
  }

  for (const path of Object.keys(modules)) {
    if (!indices.has(path)) visit(path)
  }

  return cycles.sort((left, right) => left[0].localeCompare(right[0]))
}

export function buildStaticDependencyGraph(files) {
  const byPath = new Map(files.map((item) => [item.path, item]))
  const entryPoints = ['src/main.ts'].filter((path) => byPath.has(path))
  const collectReachable = (shouldFollowDependency = () => true) => {
    const reachable = new Set(entryPoints)
    const queue = [...entryPoints]
    while (queue.length) {
      const currentPath = queue.shift()
      const current = byPath.get(currentPath)
      for (const dependency of current?.dependencies ?? []) {
        if (!shouldFollowDependency(currentPath, dependency) || reachable.has(dependency)) continue
        reachable.add(dependency)
        queue.push(dependency)
      }
    }
    return reachable
  }
  const reachable = collectReachable()
  const productionReachable = collectReachable((source, dependency) => (
    source !== 'src/router/index.ts' || !developmentRouteFiles.has(dependency)
  ))
  const developmentOnlyModules = [...reachable]
    .filter((path) => !productionReachable.has(path))
    .sort()

  const localEdges = files.reduce((total, item) => total + item.dependencies.length, 0)
  const excludedOrphanCandidates = files
    .filter((item) => !reachable.has(item.path) && getOrphanCheckExclusionReason(item.path))
    .map((item) => item.path)
    .sort()
  const excludedOrphanCandidateReasons = [...new Set(excludedOrphanCandidates
    .map((path) => getOrphanCheckExclusionReason(path)))].sort().map((reason) => {
    const paths = excludedOrphanCandidates.filter((path) => getOrphanCheckExclusionReason(path) === reason)
    return { reason, count: paths.length, examples: paths.slice(0, 3) }
  })
  const orphanCandidates = files
    .filter((item) => !reachable.has(item.path) && !getOrphanCheckExclusionReason(item.path))
    .map((item) => item.path)
    .sort()
  const modules = Object.fromEntries(files.map((item) => [item.path, item.dependencies]))
  const runtimeModules = Object.fromEntries(files.map((item) => [item.path, item.runtimeDependencies]))
  const layerBoundaryViolations = findLayerBoundaryViolations(modules)
  const iconLibraryBoundaryViolations = files.flatMap((item) => item.iconLibraryImports
    .filter((specifier) => legacyIconPackages.has(specifier)
      || item.path !== motionIconAdapterPath)
    .map((specifier) => ({ from: item.path, specifier })))
  const apiClientBoundaryViolations = files
    .filter((item) => item.dependencies.includes('src/api/client.ts') && item.path !== 'src/api/request.ts')
    .map((item) => ({ source: item.path, dependency: 'src/api/client.ts' }))

  return {
    entryPoints,
    localEdges,
    reachableModules: reachable.size,
    productionReachableModules: productionReachable.size,
    developmentOnlyModules,
    unresolvedLocalImports: files.flatMap((item) => item.unresolvedLocalImports.map((specifier) => ({ from: item.path, specifier }))),
    orphanCandidates,
    excludedOrphanCandidates,
    excludedOrphanCandidateReasons,
    cycles: findDependencyCycles(runtimeModules),
    layerBoundaryViolations,
    iconLibraryBoundaryViolations,
    apiClientBoundaryViolations,
    routeLiteralViolations: findRouteLiteralViolations(files),
    modules,
  }
}

function findLayerBoundaryViolations(modules) {
  const boundaries = [
    {
      sourcePrefix: 'src/design/',
      forbiddenPrefixes: [
        'src/api/',
        'src/components/',
        'src/composables/',
        'src/directives/',
        'src/domain/',
        'src/pages/',
        'src/router/',
        'src/stores/',
      ],
    },
    {
      sourcePrefix: 'src/domain/',
      forbiddenPrefixes: [
        'src/api/',
        'src/components/',
        'src/composables/',
        'src/design/',
        'src/pages/',
        'src/router/',
        'src/stores/',
        'src/lib/routes.ts',
      ],
    },
    {
      sourcePrefix: 'src/api/',
      forbiddenPrefixes: [
        'src/components/',
        'src/composables/',
        'src/design/',
        'src/domain/',
        'src/pages/',
        'src/router/',
        'src/stores/',
      ],
    },
    {
      sourcePrefix: 'src/stores/',
      forbiddenPrefixes: [
        'src/components/',
        'src/composables/',
        'src/design/',
        'src/directives/',
        'src/pages/',
        'src/router/',
      ],
    },
    {
      sourcePrefix: 'src/types/',
      forbiddenPrefixes: [
        'src/api/',
        'src/components/',
        'src/composables/',
        'src/design/',
        'src/directives/',
        'src/domain/',
        'src/lib/',
        'src/pages/',
        'src/router/',
        'src/stores/',
        'src/vendor/',
      ],
    },
    {
      sourcePrefix: 'src/vendor/',
      forbiddenPrefixes: [
        'src/api/',
        'src/components/',
        'src/composables/',
        'src/design/',
        'src/directives/',
        'src/domain/',
        'src/lib/',
        'src/pages/',
        'src/router/',
        'src/stores/',
      ],
    },
    {
      sourcePrefix: 'src/components/ui/',
      forbiddenPrefixes: [
        'src/api/',
        'src/composables/',
        'src/domain/',
        'src/pages/',
        'src/router/',
        'src/stores/',
      ],
    },
    {
      sourcePrefix: 'src/components/',
      forbiddenPrefixes: ['src/api/'],
    },
    {
      sourcePrefix: 'src/pages/',
      forbiddenPrefixes: ['src/api/'],
    },
  ]
  const violations = []

  for (const [source, dependencies] of Object.entries(modules)) {
    const normalizedSource = source.toLowerCase()
    if (
      normalizedSource.includes('/__tests__/')
      || normalizedSource.includes('.spec.')
      || normalizedSource.includes('.test.')
      || normalizedSource.includes('/fixtures/')
      || normalizedSource.includes('/reference/')
      || normalizedSource.includes('/dev/')
    ) continue

    for (const boundary of boundaries) {
      if (!source.startsWith(boundary.sourcePrefix)) continue

      for (const dependency of dependencies) {
        if (boundary.forbiddenPrefixes.some((prefix) => dependency.startsWith(prefix))) {
          violations.push({ source, dependency })
        }
      }
    }
  }

  return violations.sort((left, right) => (
    left.source.localeCompare(right.source) || left.dependency.localeCompare(right.dependency)
  ))
}

function findRouteLiteralViolations(files) {
  const routeDefinitions = new Set(['src/lib/routes.ts'])
  const routeDefinitionsSource = readFileSync(join(sourceRoot, 'lib', 'routes.ts'), 'utf8')
  const routePathsSource = routeDefinitionsSource.match(/export const routePaths = \{([\s\S]*?)\} as const/)?.[1] ?? ''
  const routePrefixes = [...routePathsSource.matchAll(/^\s+\w+:\s*(['"])(\/[^'"]*)\1/gm)]
    .map((match) => match[2])
    .filter((path) => path !== '/')
    .sort((left, right) => right.length - left.length)
  if (!routePrefixes.length) {
    return [{ path: 'src/lib/routes.ts', line: 1, literal: 'no static route prefixes found' }]
  }
  const escapedRoutePrefixes = routePrefixes.map((path) => path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const routeLiteralPattern = new RegExp(
    `["'\`](${escapedRoutePrefixes.join('|')})(?=/|[?#]|["'\`])`,
    'g',
  )
  const violations = []

  for (const file of files) {
    if (file.extension === '.css' || routeDefinitions.has(file.path) || file.path.startsWith('src/api/')) continue
    if (
      file.path.includes('/__tests__/')
      || file.path.includes('.spec.')
      || file.path.includes('.test.')
      || file.path.includes('/reference/')
      || file.path.includes('/dev/')
    ) continue

    const source = readFileSync(join(sourceRoot, '..', file.path.replaceAll('/', sep)), 'utf8')
    for (const match of source.matchAll(routeLiteralPattern)) {
      const line = source.slice(0, match.index).split(/\r?\n/).length
      violations.push({ path: file.path, line, literal: match[0].slice(1) })
    }
  }

  return violations.sort((left, right) => left.path.localeCompare(right.path) || left.line - right.line)
}

