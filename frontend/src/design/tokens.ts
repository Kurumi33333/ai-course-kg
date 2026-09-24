export const uiConfig = {
  searchDebounceMs: 300,
  extractionPollMs: 1800,
  exportReleaseDelayMs: 0,
  dashboardTaskLimit: 5,
  dashboardNodeLimit: 6,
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
  compact: 8,
  control: 12,
  panel: 16,
  floating: 20,
  workspace: 24,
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
  heroBubbleScale: 0.94,
  heroBubbleSloganShift: 40,
  heroBubbleSloganScale: 1.18,
} as const

/** Canonical type scale shared by routed pages and reusable controls. */
export const typographyTokens = {
  fontFamily: 'Inter, Noto Sans SC, Microsoft YaHei, system-ui, sans-serif',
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

export const semanticColors = {
  ink: '#06080c',
  blue: '#536b82',
  cream: '#e5e7eb',
  paper: '#0d1117',
  violet: '#77728f',
  violetSoftSurface: '#1a1b21',
} as const

export const graphPalette = {
  central: '#3b82f6',
  concept: '#3b82f6',
  algorithm: '#10b981',
  model: '#8b5cf6',
  application: '#f59e0b',
  chapter: '#ec4899',
  relation: '#94a3b8',
  prerequisite: '#3b82f6',
  label: '#09090b',
  labelOnColor: '#fafafa',
  nodeStroke: '#ffffff',
  softNodeStroke: '#e4e4e7',
  softBlue: '#eff6ff',
  softGreen: '#ecfdf5',
  softPurple: '#f5f3ff',
  mutedNode: '#f4f4f5',
  supervised: '#10b981',
  supervisedSoft: '#ecfdf5',
  neural: '#f59e0b',
  neuralSoft: '#fffbeb',
  reinforcement: '#ef4444',
  reinforcementSoft: '#fef2f2',
  optimization: '#18181b',
  optimizationSoft: '#f4f4f5',
  nodeShadow: 'rgba(0, 0, 0, 0.08)',
  canvas: '#ffffff',
  nodeThemes: {
    concept: {
      light: {
        accent: '#2563eb',
        fill: 'rgba(59, 130, 246, 0.12)',
        stroke: '#3b82f6',
        glow: 'rgba(96, 165, 250, 0.5)',
      },
      dark: {
        accent: '#60a5fa',
        fill: 'rgba(59, 130, 246, 0.25)',
        stroke: '#60a5fa',
        glow: 'rgba(96, 165, 250, 0.5)',
      },
    },
    algorithm: {
      light: {
        accent: '#059669',
        fill: 'rgba(16, 185, 129, 0.12)',
        stroke: '#10b981',
        glow: 'rgba(52, 211, 153, 0.5)',
      },
      dark: {
        accent: '#34d399',
        fill: 'rgba(16, 185, 129, 0.25)',
        stroke: '#34d399',
        glow: 'rgba(52, 211, 153, 0.5)',
      },
    },
    model: {
      light: {
        accent: '#7c3aed',
        fill: 'rgba(139, 92, 246, 0.12)',
        stroke: '#8b5cf6',
        glow: 'rgba(167, 139, 250, 0.5)',
      },
      dark: {
        accent: '#a78bfa',
        fill: 'rgba(139, 92, 246, 0.25)',
        stroke: '#a78bfa',
        glow: 'rgba(167, 139, 250, 0.5)',
      },
    },
    application: {
      light: {
        accent: '#d97706',
        fill: 'rgba(245, 158, 11, 0.12)',
        stroke: '#f59e0b',
        glow: 'rgba(251, 191, 36, 0.5)',
      },
      dark: {
        accent: '#fbbf24',
        fill: 'rgba(245, 158, 11, 0.25)',
        stroke: '#fbbf24',
        glow: 'rgba(251, 191, 36, 0.5)',
      },
    },
    chapter: {
      light: {
        accent: '#e11d48',
        fill: 'rgba(244, 63, 94, 0.12)',
        stroke: '#f43f5e',
        glow: 'rgba(251, 113, 133, 0.5)',
      },
      dark: {
        accent: '#fb7185',
        fill: 'rgba(244, 63, 94, 0.25)',
        stroke: '#fb7185',
        glow: 'rgba(251, 113, 133, 0.5)',
      },
    },
  },
  nodeState: {
    light: {
      activeFill: '#18181b',
      surfaceFill: 'rgba(255, 255, 255, 0.98)',
      activeLabelFill: '#ffffff',
      labelFill: '#09090b',
      inactiveShadow: 'rgba(0, 0, 0, 0.06)',
      activeShadowBlur: 24,
      inactiveShadowBlur: 6,
      shadowOffsetY: 2,
    },
    dark: {
      activeFill: '#536b82',
      surfaceFill: 'rgba(13, 17, 23, 0.97)',
      activeLabelFill: '#f4f6f8',
      labelFill: '#e5e7eb',
      inactiveShadow: 'rgba(0, 0, 0, 0.35)',
      activeShadowBlur: 24,
      inactiveShadowBlur: 6,
      shadowOffsetY: 2,
    },
  },
  edgeState: {
    light: {
      mutedStroke: 'rgba(0, 0, 0, 0.16)',
      labelFill: '#64748b',
      backgroundFill: 'rgba(255, 255, 255, 0.96)',
      backgroundStroke: 'rgba(0, 0, 0, 0.06)',
    },
    dark: {
      mutedStroke: 'rgba(255, 255, 255, 0.22)',
      labelFill: '#94a3b8',
      backgroundFill: 'rgba(13, 17, 23, 0.97)',
      backgroundStroke: 'rgba(142, 151, 163, 0.18)',
    },
  },
} as const


export const graphDesign = {
  labelSize: 16,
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
