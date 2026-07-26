export const uiConfig = {
  searchDebounceMs: 300,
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
  central: '#1167ff',
  concept: '#14b8a6',
  algorithm: '#0a84ff',
  model: '#8b5cf6',
  application: '#ff9500',
  chapter: '#94a3b8',
  relation: '#d8e2f1',
  prerequisite: '#0a84ff',
  label: '#111827',
  labelOnColor: '#ffffff',
  nodeStroke: '#ffffff',
  softNodeStroke: '#dce7f7',
  softBlue: '#eef4ff',
  softGreen: '#edf8f3',
  softPurple: '#f4efff',
  supervised: '#54c878',
  supervisedSoft: '#e9f8ee',
  neural: '#ff9800',
  neuralSoft: '#fff1df',
  reinforcement: '#ff5d64',
  reinforcementSoft: '#ffecee',
  optimization: '#46afe5',
  optimizationSoft: '#e9f6fd',
  nodeShadow: 'rgba(17, 103, 255, 0.16)',
  canvas: '#fbfdff',
} as const

export const graphDesign = {
  canvasMinHeight: 640,
  demoNodeWidth: 126,
  demoNodeHeight: 42,
  demoCenterNodeWidth: 142,
  demoCenterNodeHeight: 50,
  demoNodeRadius: 21,
  demoCenterNodeRadius: 25,
  forceNodeSize: 42,
  clusterViewportOffsetY: -45,
} as const

export const dashboardTrendHeights = [34, 52, 78, 100, 128, 80] as const
