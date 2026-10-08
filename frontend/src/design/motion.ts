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

export const motionTokens = {
  duration: {
    get micro() { return readMotionSeconds('--motion-duration-micro') },
    get quick() { return readMotionSeconds('--motion-duration-quick') },
    get standard() { return readMotionSeconds('--motion-duration-standard') },
    get slow() { return readMotionSeconds('--motion-duration-slow') },
    get pulse() { return readMotionSeconds('--motion-duration-pulse') },
    get pageTransition() { return readMotionSeconds('--motion-duration-page-transition') },
    get reviewDismiss() { return readMotionSeconds('--motion-duration-review-dismiss') },
  },
  easing: {
    get out() { return readMotionEasing() },
  },
  scale: {
    get controlPress() { return readMotionNumber('--motion-scale-control-press') || 1 },
  },
  distance: {
    get cardHover() { return readMotionNumber('--motion-distance-card-hover') },
    get arrowHover() { return readMotionNumber('--motion-distance-arrow-hover') },
    get surfaceEnter() { return readMotionNumber('--motion-distance-surface-enter') },
    get pageTransition() { return readMotionNumber('--motion-distance-page-transition') },
    get reviewDismiss() { return readMotionNumber('--motion-distance-review-dismiss') },
    get reviewStack() { return readMotionNumber('--motion-distance-review-stack') },
  },
} as const
