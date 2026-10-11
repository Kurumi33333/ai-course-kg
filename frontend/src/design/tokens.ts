export const graphDesign = {
  labelSize: 16,
  labelOpticalOffsetY: 3,
  dagNodeGap: 16,
  dagRankGap: 32,
  presetNodeWidth: 126,
  presetNodeHeight: 42,
  presetNodeRadius: 21,
  presetCenterNodeRadius: 25,
  circularRadius: 220,
  layoutReferenceWidth: 720,
  compactViewportWidth: 480,
  compactViewportPadding: 24,
  minCircularRadius: 84,
  viewportPadding: 48,
  clusterViewportOffsetY: -45,
  searchPreviewMaxNodes: 8,
  searchPreviewMaxEdges: 10,
  searchPreviewPrimarySize: [148, 50],
  searchPreviewRelatedSize: [118, 42],
  searchPreviewPositions: [
    [350, 255],
    [550, 255],
    [185, 105],
    [450, 85],
    [715, 120],
    [170, 430],
    [450, 455],
    [720, 420],
  ],
} as const

export const edgeBlurDesign = {
  blurStrengthsPx: [1, 2, 4, 8, 16, 32, 64],
} as const

export const smoothCornerDesign = {
  nativeShape: 'squircle',
  cornerSmoothing: 0.55,
  preserveSmoothing: true,
} as const
