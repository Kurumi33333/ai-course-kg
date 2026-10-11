import { readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { sourceRoot, countMatches } from './shared.mjs'

const breakpointTokenPath = 'src/styles/tokens/breakpoints.css'
const rawViewportFeature = /(?:\b(?:min|max)-(?:width|height)\s*:\s*[\d.]+(?:px|em|rem)\b|\b(?:width|height)\s*(?:<=|>=|<|>)\s*[\d.]+(?:px|em|rem)\b|\b[\d.]+(?:px|em|rem)\s*(?:<=|>=|<|>)\s*(?:width|height)\b)/i

function stripWhereSelectors(selector) {
  let result = ''
  let index = 0

  while (index < selector.length) {
    if (!selector.slice(index).match(/^:where\s*\(/i)) {
      result += selector[index]
      index += 1
      continue
    }

    let depth = 0
    let quote = ''
    let escaped = false
    while (index < selector.length) {
      const character = selector[index]
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (quote) {
        if (character === quote) quote = ''
      } else if (character === '"' || character === "'") quote = character
      else if (character === '(') depth += 1
      else if (character === ')') {
        depth -= 1
        if (depth === 0) {
          index += 1
          break
        }
      }
      index += 1
    }
  }

  return result
}

function selectorSpecificity(selector) {
  const normalized = stripWhereSelectors(selector).replace(/::[\w-]+/g, '')
  const ids = countMatches(normalized, /#[\w-]+/g)
  const classes = countMatches(normalized, /\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g)
  const elements = countMatches(
    normalized
      .replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g, ' '),
    /(?:^|[\s>+~])([a-z][\w-]*)/gi,
  )
  return { ids, classes, elements, score: ids * 100 + classes * 10 + elements }
}

export function stripCssComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '))
}

function readStyleSources(path, extension) {
  const absolutePath = join(sourceRoot, '..', path.replaceAll('/', sep))
  const fileSource = readFileSync(absolutePath, 'utf8')
  if (extension === '.vue') {
    return [...fileSource.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => {
      const sourceStart = match.index + match[0].indexOf('>') + 1
      const startingLine = countMatches(fileSource.slice(0, sourceStart), /\n/g) + 1
      return { source: match[1], startingLine }
    })
  }
  return extension === '.css' ? [{ source: fileSource, startingLine: 1 }] : []
}

function splitSelectorList(selectorList) {
  const selectors = []
  let start = 0
  let parentheses = 0
  let brackets = 0
  let quote = ''
  let escaped = false

  for (let index = 0; index < selectorList.length; index += 1) {
    const character = selectorList[index]
    if (escaped) {
      escaped = false
      continue
    }
    if (character === '\\') {
      escaped = true
      continue
    }
    if (quote) {
      if (character === quote) quote = ''
      continue
    }
    if (character === '"' || character === "'") {
      quote = character
      continue
    }
    if (character === '(') parentheses += 1
    else if (character === ')') parentheses = Math.max(0, parentheses - 1)
    else if (character === '[') brackets += 1
    else if (character === ']') brackets = Math.max(0, brackets - 1)
    else if (character === ',' && parentheses === 0 && brackets === 0) {
      selectors.push(selectorList.slice(start, index).trim())
      start = index + 1
    }
  }

  selectors.push(selectorList.slice(start).trim())
  return selectors.filter(Boolean)
}

export function analyzeCss(files) {
  const selectorCounts = new Map()
  const selectorOccurrences = new Map()
  const selectorSpecificities = new Map()
  const tokenCounts = new Map()
  const tokenOccurrences = new Map()
  let important = 0
  let hexRgbLiteralsOutsideTokens = 0
  let tokenHexRgbLiterals = 0
  let declarations = 0
  let rules = 0
  let mediaQueries = 0
  let keyframes = 0
  let tokenDeclarations = 0
  const breakpointViolations = []

  const styleFiles = files.filter((item) => item.hasStyles)
  const importantByFile = []

  for (const file of styleFiles) {
    for (const styleSource of readStyleSources(file.path, file.extension)) {
      const source = stripCssComments(styleSource.source)
      const fileImportant = countMatches(source, /!important\b/g)
      important += fileImportant
      if (fileImportant > 0) {
        const existing = importantByFile.find((item) => item.path === file.path)
        if (existing) existing.count += fileImportant
        else importantByFile.push({ path: file.path, count: fileImportant })
      }
      const colorLiteralCount = countMatches(source, /#[0-9a-f]{3,8}\b|\brgba?\(/gi)
      if (file.path.startsWith('src/styles/tokens/')) tokenHexRgbLiterals += colorLiteralCount
      else hexRgbLiteralsOutsideTokens += colorLiteralCount
      mediaQueries += countMatches(source, /@media\b/g)
      keyframes += countMatches(source, /@keyframes\b/g)
      if (file.path !== breakpointTokenPath) {
        for (const match of source.matchAll(/@(media|custom-media)\s+([^;{}]+)[;{]/g)) {
          const query = match[2].trim()
          const isDefinition = match[1] === 'custom-media'
          if (!isDefinition && !rawViewportFeature.test(query)) continue

          breakpointViolations.push({
            path: file.path,
            line: styleSource.startingLine + countMatches(source.slice(0, match.index), /\n/g),
            query,
            reason: isDefinition
              ? `breakpoint definitions belong in ${breakpointTokenPath}`
              : `raw viewport values belong in ${breakpointTokenPath}`,
          })
        }
      }
      const tokenMatches = [...source.matchAll(/(--[a-z0-9-]+)\s*:/gi)]
      tokenDeclarations += tokenMatches.length
      let tokenLine = styleSource.startingLine
      let previousTokenEnd = 0
      for (const match of tokenMatches) {
        const token = match[1]
        tokenCounts.set(token, (tokenCounts.get(token) ?? 0) + 1)
        const occurrences = tokenOccurrences.get(token) ?? []
        tokenLine += countMatches(source.slice(previousTokenEnd, match.index), /\n/g)
        previousTokenEnd = match.index + match[0].length
        occurrences.push(`${file.path}:${tokenLine}`)
        tokenOccurrences.set(token, occurrences)
      }
      declarations += countMatches(source, /:[^;{}]+;/g)

      let lastSelectorStart = 0
      let lineNumber = styleSource.startingLine
      for (const match of source.matchAll(/([^{}]+)\{/g)) {
        const selectorStart = match.index + Math.max(0, match[1].search(/\S/))
        lineNumber += countMatches(source.slice(lastSelectorStart, selectorStart), /\n/g)
        const selector = match[1].trim().replace(/\s+/g, ' ')
        lastSelectorStart = selectorStart
        if (!selector || selector.startsWith('@')) continue
        rules += 1
        for (const alternative of splitSelectorList(selector)) {
          selectorCounts.set(alternative, (selectorCounts.get(alternative) ?? 0) + 1)
          const occurrences = selectorOccurrences.get(alternative) ?? []
          occurrences.push(`${file.path}:${lineNumber}`)
          selectorOccurrences.set(alternative, occurrences)
          selectorSpecificities.set(alternative, selectorSpecificity(alternative))
        }
      }
    }
  }

  const duplicateSelectors = [...selectorCounts.entries()]
    .filter(([, count]) => count > 1)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 25)
    .map(([selector, count]) => ({ selector, count, locations: selectorOccurrences.get(selector) }))

  const duplicateTokens = [...tokenCounts.entries()]
    .filter(([, count]) => count > 1)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 50)
    .map(([token, count]) => ({ token, count, locations: tokenOccurrences.get(token) }))
  const highSpecificitySelectors = [...selectorSpecificities.entries()]
    .filter(([, specificity]) => specificity.score >= 30)
    .sort((left, right) => right[1].score - left[1].score)
    .slice(0, 25)
    .map(([selector, specificity]) => ({
      selector,
      locations: selectorOccurrences.get(selector),
      ...specificity,
    }))

  return {
    files: styleFiles.map((item) => item.path),
    important,
    importantByFile,
    hexRgbLiteralsOutsideTokens,
    tokenHexRgbLiterals,
    mediaQueries,
    breakpointViolations,
    keyframes,
    tokenDeclarations,
    declarations,
    rules,
    duplicateSelectors,
    duplicateTokens,
    highSpecificitySelectors,
  }
}

export function checkImportantRegistry(report) {
  const registryPath = join(sourceRoot, 'styles', 'important-registry.md')
  const registry = readFileSync(registryPath, 'utf8')
  const entries = new Map()
  const duplicateEntries = []

  for (const match of registry.matchAll(/^\|\s*`([^`]+)`\s*\|\s*(\d+)\s*\|/gm)) {
    const [, path, countText] = match
    if (entries.has(path)) duplicateEntries.push(path)
    entries.set(path, Number(countText))
  }

  const actual = new Map(report.css.importantByFile.map(({ path, count }) => [path, count]))
  const problems = duplicateEntries.map((path) => `duplicate registry entry: ${path}`)

  for (const [path, count] of actual) {
    if (!entries.has(path)) problems.push(`missing registry entry: ${path} (${count})`)
    else if (entries.get(path) !== count) problems.push(`count mismatch: ${path} is ${count}, registry says ${entries.get(path)}`)
  }
  for (const [path, count] of entries) {
    if (!actual.has(path)) problems.push(`stale registry entry: ${path} (registry says ${count}, source has 0)`)
  }

  return problems
}

