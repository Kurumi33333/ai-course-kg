/** Motion/Canvas adapters read the same CSS tokens as DOM transitions. */
export function readMotionSeconds(token: string): number {
  if (typeof document === 'undefined') return 0
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const amount = Number.parseFloat(value)
  if (!Number.isFinite(amount)) return 0
  return value.endsWith('ms') ? amount / 1000 : value.endsWith('s') ? amount : 0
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
    get instant() { return readMotionSeconds('--motion-duration-micro') },
    get fast() { return readMotionSeconds('--motion-duration-quick') },
    get normal() { return readMotionSeconds('--motion-duration-fast') },
    get slow() { return readMotionSeconds('--motion-duration-slow') },
    sheetReduced: 0,
    get stagger() { return readMotionSeconds('--motion-duration-stagger') },
  },
  distance: { pageEnter: 0, float: 4 },
  spring: {
    buttonPress: { type: 'spring', stiffness: 700, damping: 34, mass: 0.55 },
    buttonRelease: { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 },
    snappy: { type: 'spring', stiffness: 520, damping: 36, mass: 0.8 },
    pill: { type: 'spring', stiffness: 420, damping: 26, mass: 0.8 },
    smooth: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
    gentle: { type: 'spring', stiffness: 240, damping: 28, mass: 1 },
    sheet: { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 },
    bounce: { type: 'spring', stiffness: 420, damping: 24, mass: 0.78 },
    elastic: { type: 'spring', stiffness: 330, damping: 20, mass: 0.82 },
    float: { type: 'spring', stiffness: 210, damping: 25, mass: 0.96 },
  },
  easing: {
    get standard() { return readMotionEasing() },
    get emphasized() { return readMotionEasing() },
  },
  press: {
    button: { scale: 0.985, y: 0 },
    iconButton: { scale: 0.96, y: 0 },
    card: { scale: 0.985, y: 0 },
  },
  hover: {
    card: { y: -2 },
    arrow: { x: 2 },
  },
  page: {
    enter: {
      from: { opacity: 0 },
      to: { opacity: 1 },
      reducedFrom: { opacity: 0 },
      reducedTo: { opacity: 1 },
    },
  },
} as const

