type Insets = {
  top: number
  right: number
  bottom: number
  left: number
}

export type ShadowClippingFinding = {
  surface: string
  clippingAncestor: string
  clippedEdges: string[]
}

function splitShadowList(value: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0

  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === '(') depth += 1
    if (value[index] === ')') depth -= 1
    if (value[index] === ',' && depth === 0) {
      parts.push(value.slice(start, index).trim())
      start = index + 1
    }
  }

  parts.push(value.slice(start).trim())
  return parts.filter(Boolean)
}

function expandShadow(x: number, y: number, blur: number, spread: number): Insets {
  const radius = Math.max(0, blur * 2 + spread)
  return {
    top: Math.max(0, radius - y),
    right: Math.max(0, radius + x),
    bottom: Math.max(0, radius + y),
    left: Math.max(0, radius - x),
  }
}

function addInsets(target: Insets, value: Insets): void {
  target.top = Math.max(target.top, value.top)
  target.right = Math.max(target.right, value.right)
  target.bottom = Math.max(target.bottom, value.bottom)
  target.left = Math.max(target.left, value.left)
}

function readShadowLengths(value: string): number[] {
  return [...value.matchAll(/(-?(?:\d+|\d*\.\d+))px/g)]
    .flatMap((match) => match[1] === undefined ? [] : [Number(match[1])])
}

function readBoxShadowInsets(value: string): Insets {
  const result: Insets = { top: 0, right: 0, bottom: 0, left: 0 }

  for (const shadow of splitShadowList(value)) {
    if (/\binset\b/i.test(shadow) || /\btransparent\b/i.test(shadow)) continue

    const [x, y, blur = 0, spread = 0] = readShadowLengths(shadow)
    if (x === undefined || y === undefined) continue

    addInsets(result, expandShadow(x, y, blur, spread))
  }

  return result
}

function readDropShadowInsets(value: string): Insets {
  const result: Insets = { top: 0, right: 0, bottom: 0, left: 0 }
  const pattern = /drop-shadow\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi

  for (const match of value.matchAll(pattern)) {
    const shadow = match[1]
    if (shadow === undefined || /\btransparent\b/i.test(shadow)) continue
    const [x, y, blur = 0] = readShadowLengths(shadow)
    if (x === undefined || y === undefined) continue
    addInsets(result, expandShadow(x, y, blur, 0))
  }

  return result
}

function describe(element: Element): string {
  const classes = [...element.classList].slice(0, 3).map(name => `.${name}`).join('')
  return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${classes}`
}

function visible(element: HTMLElement, style: CSSStyleDeclaration): boolean {
  return style.display !== 'none'
    && style.visibility !== 'hidden'
    && Number(style.opacity) > 0
    && element.getClientRects().length > 0
}

function clippedEdges(surface: HTMLElement, insets: Insets, ancestor: HTMLElement): string[] {
  const surfaceRect = surface.getBoundingClientRect()
  const ancestorRect = ancestor.getBoundingClientRect()
  const clipLeft = ancestorRect.left + ancestor.clientLeft
  const clipTop = ancestorRect.top + ancestor.clientTop
  const clipRight = clipLeft + ancestor.clientWidth
  const clipBottom = clipTop + ancestor.clientHeight
  const ancestorStyle = getComputedStyle(ancestor)
  const clipsX = ancestorStyle.overflowX !== 'visible'
  const clipsY = ancestorStyle.overflowY !== 'visible'
  const paintContained = ancestorStyle.contain.split(/\s+/).includes('paint')
  const clipsWithPath = ancestorStyle.clipPath !== 'none'
  const hasMask = ancestorStyle.maskImage !== 'none'
  const clipsBounds = paintContained || clipsWithPath || hasMask
  const edges: string[] = []

  if ((clipsX || clipsBounds) && surfaceRect.left - insets.left < clipLeft - 1) edges.push('left')
  if ((clipsX || clipsBounds) && surfaceRect.right + insets.right > clipRight + 1) edges.push('right')
  if ((clipsY || clipsBounds) && surfaceRect.top - insets.top < clipTop - 1) edges.push('top')
  if ((clipsY || clipsBounds) && surfaceRect.bottom + insets.bottom > clipBottom + 1) edges.push('bottom')

  return edges
}

export function auditShadowClipping(root: ParentNode = document): ShadowClippingFinding[] {
  const findings: ShadowClippingFinding[] = []

  for (const surface of root.querySelectorAll<HTMLElement>('*')) {
    const style = getComputedStyle(surface)
    if (!visible(surface, style)) continue

    const boxShadow = readBoxShadowInsets(style.boxShadow)
    const dropShadow = readDropShadowInsets(style.filter)
    const insets: Insets = {
      top: Math.max(boxShadow.top, dropShadow.top),
      right: Math.max(boxShadow.right, dropShadow.right),
      bottom: Math.max(boxShadow.bottom, dropShadow.bottom),
      left: Math.max(boxShadow.left, dropShadow.left),
    }
    if (!insets.top && !insets.right && !insets.bottom && !insets.left) continue

    for (let ancestor = surface.parentElement; ancestor; ancestor = ancestor.parentElement) {
      const ancestorStyle = getComputedStyle(ancestor)
      const mayClip = ancestorStyle.overflowX !== 'visible'
        || ancestorStyle.overflowY !== 'visible'
        || ancestorStyle.contain.split(/\s+/).includes('paint')
        || ancestorStyle.clipPath !== 'none'
        || ancestorStyle.maskImage !== 'none'
      if (!mayClip) continue

      const edges = clippedEdges(surface, insets, ancestor)
      if (edges.length) {
        findings.push({
          surface: describe(surface),
          clippingAncestor: describe(ancestor),
          clippedEdges: edges,
        })
      }
    }
  }

  if (findings.length) {
    console.error('[shadow-clipping] Potentially clipped shadows:', findings)
    console.table(findings)
  } else {
    console.info('[shadow-clipping] No clipped shadow bounds found in the current DOM.')
  }

  return findings
}

declare global {
  interface Window {
    auditShadowClipping?: typeof auditShadowClipping
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.auditShadowClipping = auditShadowClipping
}
