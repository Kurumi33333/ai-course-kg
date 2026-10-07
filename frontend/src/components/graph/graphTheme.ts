import { graphPalette } from '../../design/tokens'

type GraphNodeCategory = keyof typeof graphPalette.nodeThemes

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
  const category = resolveNodeCategory(type)
  return graphPalette[category]
}

export function getGraphRelationColor(type: string) {
  if (type === '前置关系') return graphPalette.prerequisite
  if (type === '包含关系') return graphPalette.model
  if (type === '应用关系') return graphPalette.application
  return graphPalette.algorithm
}

export function getGraphRelationLabel(type: string) {
  if (type === '前置关系') return '前置'
  if (type === '包含关系') return '包含'
  if (type === '应用关系') return '应用'
  return '相关'
}

export function getGraphRelationLegend() {
  return [
    { label: '前置', color: graphPalette.prerequisite },
    { label: '包含', color: graphPalette.relation },
    { label: '应用', color: graphPalette.application },
    { label: '相关', color: graphPalette.chapter },
  ] as const
}

/**
 * Builds the complete G6 node theme while keeping category tokens and interaction state together.
 * The caller still owns geometry, labels, and data binding; this factory only owns visual state.
 */
export function createGraphNodeTheme(
  type: string,
  isDarkTheme: boolean,
  state: GraphNodeThemeState = {},
): GraphNodeTheme {
  const mode = isDarkTheme ? 'dark' : 'light'
  const category = graphPalette.nodeThemes[resolveNodeCategory(type)][mode]
  const nodeState = graphPalette.nodeState[mode]
  const active = Boolean(state.active || state.selected || state.hovered)

  return {
    ...category,
    nodeFill: active ? nodeState.activeFill : nodeState.surfaceFill,
    nodeStroke: active
      ? category.accent
      : (state.soft && !state.central ? nodeState.softNodeStroke : category.stroke),
    lineWidth: active ? 2.5 : 1.5,
    labelFill: active ? nodeState.activeLabelFill : nodeState.labelFill,
    shadowColor: active ? category.glow : nodeState.inactiveShadow,
    shadowBlur: active ? nodeState.activeShadowBlur : nodeState.inactiveShadowBlur,
    shadowOffsetY: nodeState.shadowOffsetY,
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
  const mode = isDarkTheme ? 'dark' : 'light'
  const edgeState = graphPalette.edgeState[mode]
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
