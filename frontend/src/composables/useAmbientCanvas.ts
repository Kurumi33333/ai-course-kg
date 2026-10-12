import { computed, onBeforeUnmount, onMounted, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'

/** Runs decorative canvas work only while visible, foregrounded, and motion is allowed. */
export function useAmbientCanvas(
  target: Ref<HTMLElement | null>,
  renderFrame: (timestamp: number) => void,
  enabled: MaybeRefOrGetter<boolean> = true,
  framesPerSecond = 30,
) {
  const intersectsViewport = ref(false)
  const pageVisible = ref(typeof document === 'undefined' || document.visibilityState === 'visible')
  const reducedMotion = ref(false)
  const active = computed(() => (
    intersectsViewport.value
    && pageVisible.value
    && !reducedMotion.value
    && toValue(enabled)
  ))

  let observer: IntersectionObserver | undefined
  let mediaQuery: MediaQueryList | undefined
  let frameId = 0
  let lastFrame = 0

  const syncPageVisibility = () => {
    pageVisible.value = document.visibilityState === 'visible'
  }
  const syncReducedMotion = () => {
    reducedMotion.value = mediaQuery?.matches ?? false
  }

  watch(active, (shouldRun) => {
    if (!shouldRun) {
      cancelAnimationFrame(frameId)
      frameId = 0
      lastFrame = 0
      return
    }

    const interval = 1000 / Math.max(1, framesPerSecond)
    const tick = (timestamp: number) => {
      if (timestamp - lastFrame >= interval) {
        renderFrame(timestamp)
        lastFrame = timestamp
      }
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
  }, { flush: 'post' })

  onMounted(() => {
    mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    syncReducedMotion()
    syncPageVisibility()
    mediaQuery.addEventListener('change', syncReducedMotion)
    document.addEventListener('visibilitychange', syncPageVisibility)

    if (typeof IntersectionObserver === 'undefined') {
      intersectsViewport.value = true
    } else if (target.value) {
      observer = new IntersectionObserver((entries) => {
        intersectsViewport.value = entries.some(entry => entry.isIntersecting)
      }, { rootMargin: '96px' })
      observer.observe(target.value)
    }
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frameId)
    observer?.disconnect()
    mediaQuery?.removeEventListener('change', syncReducedMotion)
    document.removeEventListener('visibilitychange', syncPageVisibility)
  })

  return { active }
}

/** Notify WebGL components when the app switches its CSS-token theme. */
export function useThemeClassChange(callback: () => void) {
  let observer: MutationObserver | undefined

  onMounted(() => {
    observer = new MutationObserver(callback)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  })

  onBeforeUnmount(() => observer?.disconnect())
}

/** Read a resolved CSS color token for use by a shader uniform. */
export function readCssColor(element: HTMLElement, token: string, fallback: string): string {
  const value = getComputedStyle(element).getPropertyValue(token).trim() || fallback
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return fallback
  context.fillStyle = fallback
  context.fillStyle = value
  return context.fillStyle
}

export function cssColorToRgb(color: string): [number, number, number] {
  const normalized = color.trim()
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(normalized)?.[1]
  if (hex) {
    const longHex = hex.length === 3 ? [...hex].map(value => value + value).join('') : hex
    return [0, 2, 4].map(index => Number.parseInt(longHex.slice(index, index + 2), 16) / 255) as [number, number, number]
  }

  const rgb = /^rgba?\(([^)]+)\)$/i.exec(normalized)?.[1]
  if (rgb) {
    const values = rgb.split(/[\s,/]+/).filter(Boolean).slice(0, 3)
    if (values.length === 3) {
      return values.map(value => {
        const number = Number.parseFloat(value)
        return Math.min(255, Math.max(0, number)) / 255
      }) as [number, number, number]
    }
  }
  return [0.56, 0.67, 0.78]
}
