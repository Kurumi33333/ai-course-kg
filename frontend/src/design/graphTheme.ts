const categoryColorTokens = {
  concept: '--kg-graph-category-concept',
  algorithm: '--kg-graph-category-algorithm',
  model: '--kg-graph-category-model',
  application: '--kg-graph-category-application',
  chapter: '--kg-graph-category-chapter',
} as const

type GraphNodeCategory = keyof typeof categoryColorTokens
type GraphNodeColor = 'accent' | 'fill' | 'stroke' | 'glow'

const nodeThemeColorTokens: Record<GraphNodeCategory, Record<GraphNodeColor, string>> = {
  concept: {
    accent: '--kg-graph-node-concept-accent',
    fill: '--kg-graph-node-concept-fill',
    stroke: '--kg-graph-node-concept-stroke',
    glow: '--kg-graph-node-concept-glow',
  },
  algorithm: {
    accent: '--kg-graph-node-algorithm-accent',
    fill: '--kg-graph-node-algorithm-fill',
    stroke: '--kg-graph-node-algorithm-stroke',
    glow: '--kg-graph-node-algorithm-glow',
  },
  model: {
    accent: '--kg-graph-node-model-accent',
    fill: '--kg-graph-node-model-fill',
    stroke: '--kg-graph-node-model-stroke',
    glow: '--kg-graph-node-model-glow',
  },
  application: {
    accent: '--kg-graph-node-application-accent',
    fill: '--kg-graph-node-application-fill',
    stroke: '--kg-graph-node-application-stroke',
    glow: '--kg-graph-node-application-glow',
  },
  chapter: {
    accent: '--kg-graph-node-chapter-accent',
    fill: '--kg-graph-node-chapter-fill',
    stroke: '--kg-graph-node-chapter-stroke',
    glow: '--kg-graph-node-chapter-glow',
  },
}

const graphRelations = {
  prerequisite: { type: '前置关系', label: '前置', colorToken: '--kg-graph-relation-prerequisite' },
  contains: { type: '包含关系', label: '包含', colorToken: '--kg-graph-category-relation' },
  application: { type: '应用关系', label: '应用', colorToken: categoryColorTokens.application },
  related: { type: '相关关系', label: '相关', colorToken: categoryColorTokens.chapter },
} as const

const graphRelationEntries = Object.values(graphRelations)

function graphRelationFor(type: string) {
  return graphRelationEntries.find((relation) => relation.type === type) ?? graphRelations.related
}

const nodeStateColorTokens = {
  activeFill: '--kg-graph-node-active-fill',
  surfaceFill: '--kg-graph-node-surface-fill',
  activeLabelFill: '--kg-graph-node-active-label-fill',
  labelFill: '--kg-graph-node-label-fill',
  softNodeStroke: '--kg-graph-node-soft-stroke',
  inactiveShadow: '--kg-graph-node-inactive-shadow',
} as const

const edgeStateColorTokens = {
  mutedStroke: '--kg-graph-edge-muted-stroke',
  labelFill: '--kg-graph-edge-label-fill',
  backgroundFill: '--kg-graph-edge-label-background-fill',
  backgroundStroke: '--kg-graph-edge-label-background-stroke',
} as const

let tokenRoot: HTMLElement | null = null
let tokenRootClassName = ''
let tokenStyle: CSSStyleDeclaration | null = null

function readGraphToken(token: string) {
  if (typeof document === 'undefined') return `var(${token})`

  const root = document.documentElement
  if (tokenRoot !== root || tokenRootClassName !== root.className || !tokenStyle) {
    tokenRoot = root
    tokenRootClassName = root.className
    tokenStyle = getComputedStyle(root)
  }

  return tokenStyle.getPropertyValue(token).trim() || `var(${token})`
}

export type GraphNodeThemeState = {
  active?: boolean
  selected?: boolean
  hovered?: boolean
  central?: boolean
  soft?: boolean
}

export type GraphNodeTheme = {
  accent: string
  fill: string
  stroke: string
  glow: string
  nodeFill: string
  nodeStroke: string
  lineWidth: number
  labelFill: string
  shadowColor: string
  shadowBlur: number
  shadowOffsetY: number
}

export type GraphEdgeStyleOptions = {
  relationType: string
  isDarkTheme: boolean
  selected?: boolean
  lineWidth?: number
  showLabel?: boolean
}

export type GraphEdgeStyle = {
  labelText: string
  labelAutoRotate: boolean
  endArrow: boolean
  stroke: string
  lineWidth: number
  opacity: number
  labelFill: string
  labelFontSize: number
  labelFontWeight: number
  labelBackgroundFill: string
  labelBackgroundRadius: number
  labelBackgroundPadding: [number, number, number, number]
  labelBackgroundStroke: string
  labelBackgroundLineWidth: number
}

function resolveNodeCategory(type: string): GraphNodeCategory {
  if (type === '算法') return 'algorithm'
  if (type === '模型') return 'model'
  if (type === '应用' || type === '工具') return 'application'
  if (type === '章节') return 'chapter'
  return 'concept'
}

export function getGraphNodeCategoryColor(type: string) {
  return readGraphToken(categoryColorTokens[resolveNodeCategory(type)])
}

export function getGraphRelationColor(type: string) {
  return readGraphToken(graphRelationFor(type).colorToken)
}

export function getGraphRelationLabel(type: string) {
  return graphRelationFor(type).label
}

export function getGraphRelationLegend() {
  return graphRelationEntries.map(({ label, colorToken }) => ({
    label,
    color: readGraphToken(colorToken),
  }))
}

/**
 * Builds the complete G6 node theme while keeping category tokens and interaction state together.
 * The caller still owns geometry, labels, and data binding; this factory only owns visual state.
 */
export function createGraphNodeTheme(
  type: string,
  state: GraphNodeThemeState = {},
): GraphNodeTheme {
  const categoryTokens = nodeThemeColorTokens[resolveNodeCategory(type)]
  const category = {
    accent: readGraphToken(categoryTokens.accent),
    fill: readGraphToken(categoryTokens.fill),
    stroke: readGraphToken(categoryTokens.stroke),
    glow: readGraphToken(categoryTokens.glow),
  }
  const active = Boolean(state.active || state.selected || state.hovered)

  return {
    ...category,
    nodeFill: readGraphToken(active ? nodeStateColorTokens.activeFill : nodeStateColorTokens.surfaceFill),
    nodeStroke: active
      ? category.accent
      : (state.soft && !state.central
        ? readGraphToken(nodeStateColorTokens.softNodeStroke)
        : category.stroke),
    lineWidth: active ? 2.5 : 1.5,
    labelFill: readGraphToken(active ? nodeStateColorTokens.activeLabelFill : nodeStateColorTokens.labelFill),
    shadowColor: active ? category.glow : readGraphToken(nodeStateColorTokens.inactiveShadow),
    shadowBlur: active ? 24 : 6,
    shadowOffsetY: 2,
  }
}

/** Builds the complete G6 edge style for a relation and selection state. */
export function createGraphEdgeStyle({
  relationType,
  isDarkTheme,
  selected = false,
  lineWidth,
  showLabel = true,
}: GraphEdgeStyleOptions): GraphEdgeStyle {
  const edgeState = {
    mutedStroke: readGraphToken(edgeStateColorTokens.mutedStroke),
    labelFill: readGraphToken(edgeStateColorTokens.labelFill),
    backgroundFill: readGraphToken(edgeStateColorTokens.backgroundFill),
    backgroundStroke: readGraphToken(edgeStateColorTokens.backgroundStroke),
  }
  const activeColor = getGraphRelationColor(relationType)

  return {
    labelText: showLabel ? getGraphRelationLabel(relationType) : '',
    labelAutoRotate: false,
    endArrow: true,
    stroke: selected ? activeColor : edgeState.mutedStroke,
    lineWidth: selected ? 2.2 : (lineWidth || 1.2),
    opacity: selected ? 1 : (isDarkTheme ? 0.75 : 0.65),
    labelFill: selected ? activeColor : edgeState.labelFill,
    labelFontSize: selected ? 11 : 10,
    labelFontWeight: selected ? 700 : 500,
    labelBackgroundFill: edgeState.backgroundFill,
    labelBackgroundRadius: 4,
    labelBackgroundPadding: [2, 6, 2, 6],
    labelBackgroundStroke: edgeState.backgroundStroke,
    labelBackgroundLineWidth: 1,
  }
}
