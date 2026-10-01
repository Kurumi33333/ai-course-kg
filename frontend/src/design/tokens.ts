export const uiConfig = {
  searchDebounceMs: 300,
  extractionPollMs: 1800,
  exportReleaseDelayMs: 0,
  dashboardTaskLimit: 5,
  dashboardNodeLimit: 6,
  dashboardActivityLimit: 4,
  dashboardExtractionPageSize: 100,
  dashboardResourcePageSize: 100,
  graphRelatedNodeLimit: 5,
  recentSearchLimit: 6,
  defaultPageSize: 20,
  reviewPageSize: 10,
  graphMaxNodes: 500,
  learningPathMaxDepth: 5,
  bulkAcceptMinConfidence: 0.85,
  confidenceMin: 0,
  confidenceMax: 1,
  confidenceStep: 0.01,
  graphNodePageSize: 200,
  graphRelationPageSize: 300,
  mobileDrawerMaxWidth: 360,
  sheetMobileMaxHeight: 92,
} as const

/** Shared geometry contract for the iOS26-like workbench surfaces. */
export const radiusTokens = {
  compact: 16,
  control: 20,
  panel: 28,
  floating: 28,
  workspace: 28,
  pill: 9999,
} as const

export const layoutTokens = {
  headerHeight: 48,
  sidebarWidth: 176,
  sidebarNavItemHeight: 32,
  controlHeight: 32,
  controlHeightSmall: 28,
  desktopDataRowMinHeight: 36,
  desktopDataRowMaxHeight: 40,
  mobileTouchTargetMinHeight: 40,
  mobileTouchTargetRecommendedHeight: 44,
  bodyFontSize: 14,
  denseDataFontSize: 13,
} as const

/** Values consumed directly by the animated bubble renderer. CSS owns UI geometry. */
export const dashboardHomeDesign = {
  heroBubbleScale: 0.76,
  heroBubbleSloganShift: 22,
  heroBubbleSloganScale: 0.92,
} as const

/** Canonical type scale shared by routed pages and reusable controls. */
export const typographyTokens = {
  overline: 10,
  caption: 12,
  label: 12,
  bodySmall: 13,
  body: 14,
  titleSmall: 16,
  sectionTitle: 18,
  title: 20,
  heading: 24,
  pageTitle: 36,
  workspaceTitle: 40,
} as const

export const statusTone = {
  pending: 'warning',
  running: 'info',
  completed: 'success',
  failed: 'danger',
  accepted: 'success',
  edited: 'info',
  rejected: 'danger',
  admin: 'info',
  user: 'muted',
} as const

export const graphPalette = {
  central: '#456482',
  concept: '#587595',
  algorithm: '#69867b',
  model: '#787b8f',
  application: '#9a7d4f',
  chapter: '#956c75',
  relation: '#8c9bad',
  prerequisite: '#456482',
  label: '#283248',
  labelOnColor: '#ffffff',
  nodeStroke: '#ffffff',
  softBlue: '#e8eef3',
  softGreen: '#eaf1eb',
  softPurple: '#eeedf2',
  mutedNode: '#f1f3f5',
  supervised: '#56775e',
  supervisedSoft: '#eaf1eb',
  neural: '#8a6a25',
  neuralSoft: '#f3eddd',
  reinforcement: '#a84f4a',
  reinforcementSoft: '#f4e9e7',
  optimization: '#456482',
  optimizationSoft: '#f1f3f5',
  nodeShadow: 'rgba(0, 0, 0, 0.08)',
  canvas: '#ffffff',
  nodeThemes: {
    concept: {
      light: {
        accent: '#587595',
        fill: 'rgba(88, 117, 149, 0.12)',
        stroke: '#587595',
        glow: 'rgba(88, 117, 149, 0.22)',
      },
      dark: {
        accent: '#a9bed4',
        fill: 'rgba(155, 181, 208, 0.14)',
        stroke: '#9bb5d0',
        glow: 'rgba(155, 181, 208, 0.24)',
      },
    },
    algorithm: {
      light: {
        accent: '#56775e',
        fill: 'rgba(86, 119, 94, 0.12)',
        stroke: '#69867b',
        glow: 'rgba(105, 134, 123, 0.22)',
      },
      dark: {
        accent: '#b8d0bd',
        fill: 'rgba(145, 177, 157, 0.16)',
        stroke: '#91b19d',
        glow: 'rgba(145, 177, 157, 0.24)',
      },
    },
    model: {
      light: {
        accent: '#73758a',
        fill: 'rgba(115, 117, 138, 0.12)',
        stroke: '#8b8d9f',
        glow: 'rgba(139, 141, 159, 0.22)',
      },
      dark: {
        accent: '#c0bdd0',
        fill: 'rgba(171, 167, 191, 0.16)',
        stroke: '#aba7bf',
        glow: 'rgba(171, 167, 191, 0.24)',
      },
    },
    application: {
      light: {
        accent: '#8a6a25',
        fill: 'rgba(138, 106, 37, 0.12)',
        stroke: '#9a7d4f',
        glow: 'rgba(154, 125, 79, 0.22)',
      },
      dark: {
        accent: '#e2c995',
        fill: 'rgba(199, 165, 106, 0.16)',
        stroke: '#c7a56a',
        glow: 'rgba(199, 165, 106, 0.24)',
      },
    },
    chapter: {
      light: {
        accent: '#905f68',
        fill: 'rgba(144, 95, 104, 0.12)',
        stroke: '#956c75',
        glow: 'rgba(149, 108, 117, 0.22)',
      },
      dark: {
        accent: '#e4b0a9',
        fill: 'rgba(195, 131, 123, 0.16)',
        stroke: '#c3837b',
        glow: 'rgba(195, 131, 123, 0.24)',
      },
    },
  },
  nodeState: {
    light: {
      activeFill: '#456482',
      surfaceFill: 'rgba(255, 255, 255, 0.98)',
      activeLabelFill: '#ffffff',
      labelFill: '#283248',
      softNodeStroke: '#d4d9e0',
      inactiveShadow: 'rgba(0, 0, 0, 0.06)',
      activeShadowBlur: 24,
      inactiveShadowBlur: 6,
      shadowOffsetY: 2,
    },
    dark: {
      activeFill: '#536b82',
      surfaceFill: 'rgba(17, 25, 35, 0.97)',
      activeLabelFill: '#edf2f7',
      labelFill: '#edf2f7',
      softNodeStroke: '#45596e',
      inactiveShadow: 'rgba(0, 0, 0, 0.35)',
      activeShadowBlur: 24,
      inactiveShadowBlur: 6,
      shadowOffsetY: 2,
    },
  },
  edgeState: {
    light: {
      mutedStroke: 'rgba(40, 50, 72, 0.16)',
      labelFill: '#667085',
      backgroundFill: 'rgba(255, 255, 255, 0.96)',
      backgroundStroke: 'rgba(40, 50, 72, 0.08)',
    },
    dark: {
      mutedStroke: 'rgba(163, 176, 191, 0.18)',
      labelFill: '#a3b0bf',
      backgroundFill: 'rgba(17, 25, 35, 0.97)',
      backgroundStroke: 'rgba(163, 176, 191, 0.18)',
    },
  },
} as const


export const graphDesign = {
  labelSize: 16,
  labelOpticalOffsetY: 3,
  dagNodeGap: 16,
  dagRankGap: 32,
  canvasMinHeight: 380,
  presetNodeWidth: 126,
  presetNodeHeight: 42,
  presetNodeRadius: 21,
  presetCenterNodeRadius: 25,
  forceNodeSize: 42,
  circularRadius: 220,
  forceLinkDistance: 150,
  forceNodeStrength: -220,
  forceEdgeStrength: 0.5,
  forceEdgeOpacity: 0.58,
  layoutReferenceWidth: 720,
  compactViewportWidth: 480,
  compactViewportPadding: 24,
  compactCircularRadius: 120,
  compactForceLinkDistance: 104,
  compactForceNodeStrength: -140,
  minCircularRadius: 84,
  nodeLabelOffset: 9,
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

export const componentStateTokens = {
  fieldErrorGap: 6,
  componentStateGridGap: 16,
  componentStatePanelPadding: 18,
  componentStateEmptyIconSize: 34,
} as const

export const optimizedLayoutTokens = {
  pageGap: 14,
  dashboardHeroHeight: 82,
  dashboardCourseHeight: 236,
  dashboardLowerHeight: 280,
  graphDetailWidth: 328,
  graphCanvasMinHeight: 560,
  reviewDetailWidth: 360,
  reviewRowMinHeight: 64,
  courseDetailResourceMinHeight: 540,
  courseDetailTaskMinHeight: 540,
  componentStateGridGap: 14,
  drawerTransitionMs: 240,
} as const

export const responsiveAcceptanceTokens = {
  mobileBreakpointPx: 768,
  tabletBreakpointPx: 1024,
  reviewMobileListGap: 10,
  reviewMobileItemPadding: 14,
  reviewMobileTouchHeight: 40,
  reviewTaskFilterWidth: 250,
  reviewDetailEmptyMinHeight: 180,
  usersMobileItemPadding: 14,
  resourceWorkspaceMinWidth: 360,
  extractionWorkspaceMinWidth: 320,
  graphAccessibleListMaxHeight: 144,
  graphAccessibleListMaxHeightMobile: 168,
  graphScrollMarginTop: 128,
  mobileContentPadding: 12,
  actionGap: 8,
  copyGap: 4,
  mobileConfidenceBarHeight: 6,
  mobileEvidenceTopMargin: 6,
  mobileDetailEmptyPadding: 24,
} as const

export const edgeBlurDesign = {
  blurStrengthsPx: [1, 2, 4, 8, 16, 32, 64],
} as const

export const smoothCornerDesign = {
  nativeShape: 'squircle',
  cornerSmoothing: 0.55,
  preserveSmoothing: true,
} as const
