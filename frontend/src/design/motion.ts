/** Read the shared CSS timing scale in units Motion-V expects. */
export function readMotionSeconds(token: string): number {
  if (typeof document === 'undefined') return 0
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const amount = Number.parseFloat(value)
  if (!Number.isFinite(amount)) return 0
  return value.endsWith('ms') ? amount / 1000 : value.endsWith('s') ? amount : 0
}

export function readMotionNumber(token: string): number {
  if (typeof document === 'undefined') return 0
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const amount = Number.parseFloat(value)
  return Number.isFinite(amount) ? amount : 0
}

export function readMotionEasing(): [number, number, number, number] {
  if (typeof document === 'undefined') return [0, 0, 1, 1]
  const value = getComputedStyle(document.documentElement).getPropertyValue('--motion-ease-out')
  const points = value.match(/cubic-bezier\(([^)]+)\)/)?.[1]?.split(',').map(Number)
  return points?.length === 4 && points.every(Number.isFinite)
    ? points as [number, number, number, number] : [0, 0, 1, 1]
}

function readMotionLinearEasing(): string {
  if (typeof document === 'undefined') return 'linear'
  return getComputedStyle(document.documentElement).getPropertyValue('--motion-ease-linear').trim() || 'linear'
}

export const motionTokens = {
  stagger: {
    get textSplit() { return readMotionSeconds('--motion-stagger-text-split') },
    get landingFolderItem() { return readMotionSeconds('--motion-stagger-landing-folder-item') },
  },
  duration: {
    get micro() { return readMotionSeconds('--motion-duration-micro') },
    get quick() { return readMotionSeconds('--motion-duration-quick') },
    get standard() { return readMotionSeconds('--motion-duration-standard') },
    get slow() { return readMotionSeconds('--motion-duration-slow') },
    get reduced() { return readMotionSeconds('--motion-duration-reduced') },
    get pulse() { return readMotionSeconds('--motion-duration-pulse') },
    get landingScene() { return readMotionSeconds('--motion-duration-landing-scene') },
    get pageTransition() { return readMotionSeconds('--motion-duration-page-transition') },
    get reviewDismiss() { return readMotionSeconds('--motion-duration-review-dismiss') },
  },
  easing: {
    get out() { return readMotionEasing() },
    get linear() { return readMotionLinearEasing() },
  },
  scale: {
    get controlPress() { return readMotionNumber('--motion-scale-control-press') || 1 },
  },
  blur: {
    get textEnter() { return readMotionNumber('--motion-blur-text-enter') },
  },
  distance: {
    get cardHover() { return readMotionNumber('--motion-distance-card-hover') },
    get arrowHover() { return readMotionNumber('--motion-distance-arrow-hover') },
    get surfaceEnter() { return readMotionNumber('--motion-distance-surface-enter') },
    get pageTransition() { return readMotionNumber('--motion-distance-page-transition') },
    get reviewDismiss() { return readMotionNumber('--motion-distance-review-dismiss') },
    get reviewStack() { return readMotionNumber('--motion-distance-review-stack') },
  },
  spring: {
    get landingScrollStiffness() { return readMotionNumber('--motion-spring-landing-scroll-stiffness') },
    get landingScrollDamping() { return readMotionNumber('--motion-spring-landing-scroll-damping') },
    get landingScrollMass() { return readMotionNumber('--motion-spring-landing-scroll-mass') || 1 },
    get conceptMorphStiffness() { return readMotionNumber('--motion-spring-concept-morph-stiffness') },
    get conceptMorphDamping() { return readMotionNumber('--motion-spring-concept-morph-damping') },
    get conceptMorphMass() { return readMotionNumber('--motion-spring-concept-morph-mass') || 1 },
  },
} as const
