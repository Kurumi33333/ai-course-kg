import { createGraphNodeTheme, type GraphNodeTheme } from '../../design/graphTheme'
import type { GraphEdge, GraphNode } from '../../types'

type PreviewPosition = { x: number; y: number }
type PreviewPoint = PreviewPosition & {
  node: GraphNode
  width: number
  height: number
  isFocus: boolean
  theme: GraphNodeTheme
  label: string
}

export type DashboardGraphPreviewDiagram = {
  points: PreviewPoint[]
  lines: Array<{ id: string; path: string; label: string }>
  overflow: { x: number; y: number; path: string; label: string; title: string } | null
  viewBox: string
}

type DashboardGraphPreviewInput = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  nodeCount: number
  compact: boolean
}

type PositionedNode = PreviewPosition & { width: number; height: number }

function slotsForNetwork(neighborCount: number, compact: boolean): PreviewPosition[] {
  const center = compact ? { x: 150, y: 105 } : { x: 220, y: 104 }
  const neighbors = compact
    ? [
        { x: 150, y: 30 },
        { x: 245, y: 78 },
        { x: 220, y: 174 },
        { x: 80, y: 174 },
        { x: 55, y: 78 },
      ]
    : [
        { x: 220, y: 28 },
        { x: 370, y: 75 },
        { x: 335, y: 174 },
        { x: 105, y: 174 },
        { x: 70, y: 75 },
      ]

  return [center, ...neighbors.slice(0, neighborCount)]
}

function makeEdgePath(source: PositionedNode, target: PositionedNode) {
  const isHorizontal = Math.abs(target.x - source.x) >= Math.abs(target.y - source.y)

  if (isHorizontal) {
    const direction = Math.sign(target.x - source.x) || 1
    const startX = source.x + direction * (source.width / 2 + 2)
    const endX = target.x - direction * (target.width / 2 + 7)
    const curveOffset = Math.min(18, Math.abs(endX - startX) * 0.35)

    return [
      'M', startX, source.y,
      'C', startX + direction * curveOffset, source.y,
      endX - direction * curveOffset, target.y,
      endX, target.y,
    ].join(' ')
  }

  const direction = Math.sign(target.y - source.y) || 1
  const startY = source.y + direction * (source.height / 2 + 2)
  const endY = target.y - direction * (target.height / 2 + 7)
  const curveOffset = Math.min(18, Math.abs(endY - startY) * 0.35)

  return [
    'M', source.x, startY,
    'C', source.x, startY + direction * curveOffset,
    target.x, endY - direction * curveOffset,
    target.x, endY,
  ].join(' ')
}

function shortenLabel(value: string, maxCharacters: number) {
  const trimmed = value.trim()
  const characters = Array.from(trimmed)
  return characters.length > maxCharacters
    ? `${characters.slice(0, maxCharacters - 1).join('')}…`
    : trimmed
}

function measureLabel(value: string) {
  return Array.from(value).reduce((width, character) => (
    width + (character.charCodeAt(0) > 255 ? 11 : 7)
  ), 0)
}

export function createDashboardGraphPreview({
  nodes,
  edges,
  nodeCount,
  compact,
}: DashboardGraphPreviewInput): DashboardGraphPreviewDiagram {
  const viewBox = compact ? '0 0 300 216' : '0 0 440 232'
  const nodeById = new Map(nodes.map((node) => [node.id, node]))
  const degree = new Map(nodes.map((node) => [node.id, 0]))
  const validEdges = edges.filter((edge) => nodeById.has(edge.source) && nodeById.has(edge.target))

  for (const edge of validEdges) {
    degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1)
  }

  const orderedNodes = [...nodes].sort((left, right) => (
    (degree.get(right.id) ?? 0) - (degree.get(left.id) ?? 0)
    || left.node_id - right.node_id
  ))
  const focusNode = orderedNodes[0]
  if (!focusNode) return { points: [], lines: [], overflow: null, viewBox }

  const incidentEdges = validEdges
    .filter((edge) => edge.source === focusNode.id || edge.target === focusNode.id)
    .sort((left, right) => left.relation_id - right.relation_id)
  const neighborsById = new Map<string, { node: GraphNode; edge: GraphEdge | null }>()
  for (const edge of incidentEdges) {
    const neighborId = edge.source === focusNode.id ? edge.target : edge.source
    const node = nodeById.get(neighborId)
    if (node && !neighborsById.has(node.id)) neighborsById.set(node.id, { node, edge })
  }

  let neighbors = [...neighborsById.values()]
    .sort((left, right) => (
      (degree.get(right.node.id) ?? 0) - (degree.get(left.node.id) ?? 0)
      || left.node.node_id - right.node.node_id
    ))
    .slice(0, 5)

  if (!neighbors.length) {
    neighbors = orderedNodes.slice(1, 6).map((node) => ({ node, edge: null }))
  }

  const visibleNodes = [focusNode, ...neighbors.map(({ node }) => node)]
  const networkSlots = slotsForNetwork(neighbors.length, compact)
  const points = visibleNodes.map((node, index): PreviewPoint => {
    const isFocus = index === 0
    const label = shortenLabel(node.label, 6)
    const maxWidth = compact ? 108 : 96

    return {
      node,
      ...networkSlots[index]!,
      isFocus,
      height: isFocus ? 30 : 28,
      theme: createGraphNodeTheme(node.type, {
        active: isFocus,
        central: isFocus,
        soft: true,
      }),
      label,
      width: Math.max(68, Math.min(maxWidth, measureLabel(label) + 18)),
    }
  })
  const pointById = new Map(points.map((point) => [point.node.id, point]))
  const lines = neighbors.flatMap(({ edge }) => {
    if (!edge) return []
    const source = pointById.get(edge.source)
    const target = pointById.get(edge.target)
    if (!source || !target) return []

    return { id: edge.id, path: makeEdgePath(source, target), label: edge.label }
  })
  const focusPoint = points[0]!
  const hiddenNodeCount = Math.max(0, Math.max(nodeCount, nodes.length) - points.length)
  let overflow: DashboardGraphPreviewDiagram['overflow'] = null

  if (hiddenNodeCount > 0) {
    const overflowX = compact ? 150 : 220
    const overflowY = compact ? 204 : 220
    overflow = {
      x: overflowX,
      y: overflowY,
      path: [
        'M', focusPoint.x, focusPoint.y + focusPoint.height / 2,
        'C', focusPoint.x, focusPoint.y + 48,
        overflowX, overflowY - 40,
        overflowX, overflowY - 14,
      ].join(' '),
      label: hiddenNodeCount > 99 ? '99+' : '+' + hiddenNodeCount,
      title: '另有 ' + hiddenNodeCount + ' 个知识点',
    }
  }

  return { points, lines, overflow, viewBox }
}
