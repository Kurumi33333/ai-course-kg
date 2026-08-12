export const motionTokens = {
  duration: { instant: 0.08, fast: 0.16, normal: 0.24, slow: 0.36, sheetReduced: 0.2 },
  distance: { pageEnter: 8 },
  spring: {
    buttonPress: { type: 'spring', stiffness: 700, damping: 34, mass: 0.55 },
    buttonRelease: { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 },
    snappy: { type: 'spring', stiffness: 520, damping: 36, mass: 0.8 },
    pill: { type: 'spring', stiffness: 420, damping: 26, mass: 0.8 },
    smooth: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
    gentle: { type: 'spring', stiffness: 240, damping: 28, mass: 1 },
    sheet: { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 },
  },
  easing: { standard: [0.22, 1, 0.36, 1], emphasized: [0.16, 1, 0.3, 1] },
  press: {
    button: { scale: 0.965, y: 1 },
    iconButton: { scale: 0.92, y: 0 },
    card: { scale: 0.985, y: 0 },
  },
  hover: {
    card: { y: -3, scale: 1.004 },
  },
} as const
