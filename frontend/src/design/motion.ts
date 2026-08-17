export const motionTokens = {
  duration: { instant: 0.08, fast: 0.15, normal: 0.22, slow: 0.3, sheetReduced: 0.2 },
  distance: { pageEnter: 8, float: 4 },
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
  easing: { standard: [0.16, 1, 0.3, 1], emphasized: [0.16, 1, 0.3, 1] },
  press: {
    button: { scale: 0.985, y: 0 },
    iconButton: { scale: 0.96, y: 0 },
    card: { scale: 0.985, y: 0 },
  },
  hover: {
    card: { y: -2, scale: 1.002 },
  },
  page: {
    enter: {
      from: { opacity: 0, y: 6, filter: 'blur(2px)' },
      to: { opacity: 1, y: 0, filter: 'blur(0px)' },
      reducedFrom: { opacity: 0 },
      reducedTo: { opacity: 1 },
    },
  },
} as const

