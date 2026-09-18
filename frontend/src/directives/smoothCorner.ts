import { getSvgPath } from 'figma-squircle'
import type { Directive } from 'vue'
import { smoothCornerDesign } from '../design/tokens'

type SmoothCornerState = {
  observer?: ResizeObserver
  frame: number | null
  schedule: () => void
  onWindowResize: () => void
  originalCornerShape: string
  originalClipPath: string
  originalWebkitClipPath: string
  originalPath: string
}

type SmoothCornerElement = HTMLElement & {
  __smoothCornerState?: SmoothCornerState
}

function scheduleFrame(callback: () => void) {
  if (typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(callback)
  }

  return window.setTimeout(callback, 0)
}

function cancelFrame(frame: number | null) {
  if (frame === null) return

  if (typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(frame)
    return
  }

  window.clearTimeout(frame)
}

function parseRadius(value: string, dimension: number) {
  const normalizedValue = value.split('/')[0]?.trim() || value.trim()
  if (normalizedValue.endsWith('%')) {
    const percentage = Number.parseFloat(normalizedValue)
    return Number.isFinite(percentage) ? (percentage / 100) * dimension : 0
  }

  const pixels = Number.parseFloat(normalizedValue)
  return Number.isFinite(pixels) ? pixels : 0
}

function supportsNativeCornerShape() {
  return typeof CSS !== 'undefined'
    && typeof CSS.supports === 'function'
    && CSS.supports('corner-shape', smoothCornerDesign.nativeShape)
}

function supportsClipPathPath() {
  return typeof CSS !== 'undefined'
    && typeof CSS.supports === 'function'
    && (
      CSS.supports('clip-path', 'path("M 0 0")')
      || CSS.supports('clip-path', "path('M 0 0')")
    )
}

function restoreInlineProperty(element: HTMLElement, property: string, value: string) {
  if (value) {
    element.style.setProperty(property, value)
  } else {
    element.style.removeProperty(property)
  }
}

function restoreClipPath(element: SmoothCornerElement, state: SmoothCornerState) {
  restoreInlineProperty(element, 'clip-path', state.originalClipPath)
  restoreInlineProperty(element, '-webkit-clip-path', state.originalWebkitClipPath)
  restoreInlineProperty(element, '--kg-squircle-path', state.originalPath)
}

function restoreCornerShape(element: SmoothCornerElement, state: SmoothCornerState) {
  restoreInlineProperty(element, 'corner-shape', state.originalCornerShape)
}

function clearReadyState(element: SmoothCornerElement, mode?: string) {
  delete element.dataset.squircleReady
  if (mode) element.dataset.squircleMode = mode
  else delete element.dataset.squircleMode
}

function isPillOrCircle(element: HTMLElement, width: number, height: number, radii: number[]) {
  if (
    element.dataset.shape === 'pill'
    || element.dataset.shape === 'circle'
    || (typeof element.className === 'string' && (
      element.className.includes('rounded-full')
      || element.className.includes('radius-pill')
      || element.className.includes('tab-pill')
    ))
  ) {
    return true
  }
  const pillRadius = Math.min(width, height) / 2
  return radii.every((radius) => radius >= pillRadius - smoothCornerDesign.pillTolerancePx)
}

function updatePath(element: SmoothCornerElement) {
  const state = element.__smoothCornerState
  if (!state) return

  const { width, height } = element.getBoundingClientRect()
  if (width <= 0 || height <= 0) return

  const computedStyle = window.getComputedStyle(element)
  const inlineRadius = element.style.borderRadius
  const radii = {
    topLeftCornerRadius: parseRadius(computedStyle.borderTopLeftRadius || inlineRadius, width),
    topRightCornerRadius: parseRadius(computedStyle.borderTopRightRadius || inlineRadius, width),
    bottomRightCornerRadius: parseRadius(computedStyle.borderBottomRightRadius || inlineRadius, width),
    bottomLeftCornerRadius: parseRadius(computedStyle.borderBottomLeftRadius || inlineRadius, width),
  }
  const radiusValues = Object.values(radii)

  if (radiusValues.every((radius) => radius <= 0) || isPillOrCircle(element, width, height, radiusValues)) {
    restoreClipPath(element, state)
    restoreCornerShape(element, state)
    clearReadyState(element, 'excluded')
    return
  }

  if (supportsNativeCornerShape()) {
    restoreClipPath(element, state)
    element.style.setProperty('corner-shape', smoothCornerDesign.nativeShape)
    element.dataset.squircleReady = 'true'
    element.dataset.squircleMode = 'native'
    return
  }

  restoreCornerShape(element, state)
  // Keep the fallback active for interactive elements too. Otherwise
  // Chromium browsers render buttons as ordinary rounded rectangles when
  // native corner-shape is unavailable.
  if (!supportsClipPathPath()) {
    restoreClipPath(element, state)
    clearReadyState(element, 'radius-fallback')
    return
  }

  const path = getSvgPath({
    ...radii,
    width,
    height,
    cornerSmoothing: smoothCornerDesign.cornerSmoothing,
    preserveSmoothing: smoothCornerDesign.preserveSmoothing,
  })
  const clipPath = `path('${path}')`

  element.style.setProperty('--kg-squircle-path', clipPath)
  element.style.clipPath = 'var(--kg-squircle-path)'
  element.style.setProperty('-webkit-clip-path', 'var(--kg-squircle-path)')
  element.dataset.squircleReady = 'true'
  element.dataset.squircleMode = 'figma-clip-path'
}

function mount(element: SmoothCornerElement) {
  const state: SmoothCornerState = {
    frame: null,
    schedule: () => undefined,
    onWindowResize: () => schedule(),
    originalCornerShape: element.style.getPropertyValue('corner-shape'),
    originalClipPath: element.style.clipPath,
    originalWebkitClipPath: element.style.getPropertyValue('-webkit-clip-path'),
    originalPath: element.style.getPropertyValue('--kg-squircle-path'),
  }
  element.__smoothCornerState = state
  element.dataset.squircle = 'true'

  function schedule() {
    cancelFrame(state.frame)
    state.frame = scheduleFrame(() => {
      state.frame = null
      updatePath(element)
    })
  }
  state.schedule = schedule

  if (typeof ResizeObserver !== 'undefined') {
    state.observer = new ResizeObserver(schedule)
    state.observer.observe(element)
  } else {
    window.addEventListener('resize', state.onWindowResize)
  }

  schedule()
}

function unmount(element: SmoothCornerElement) {
  const state = element.__smoothCornerState
  if (!state) return

  cancelFrame(state.frame)
  state.observer?.disconnect()
  window.removeEventListener('resize', state.onWindowResize)
  restoreClipPath(element, state)
  restoreCornerShape(element, state)
  delete element.dataset.squircle
  delete element.dataset.squircleReady
  delete element.dataset.squircleMode
  delete element.__smoothCornerState
}

export const vSmoothCorner: Directive<SmoothCornerElement> = {
  mounted: mount,
  updated: (element) => {
    if (element.__smoothCornerState) {
      element.__smoothCornerState.schedule()
    } else {
      mount(element)
    }
  },
  beforeUnmount: unmount,
}
