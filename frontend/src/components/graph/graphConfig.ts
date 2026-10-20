import { graphDesign } from '../../design/tokens'
import { createGraphEdgeStyle, createGraphNodeTheme } from '../../design/graphTheme'
import { computeSmartInitialLayout, graphNodePillSize } from '../../lib/graphLayout'
import type { GraphEdge, GraphNode } from '../../types'
import type { G6LayoutType, Graph as G6Graph } from '../../vendor/g6Runtime'
import type { KnowledgeGraphRendererProps } from './graphTypes'

type VisualGraphNode = GraphNode & {
  x?: number
  y?: number
  size?: [number, number]
  central?: boolean
}

type VisualGraphEdge = GraphEdge & { lineWidth?: number }

type GraphNodeState = {
  isActive: boolean
  style: {
    fill: string
    stroke: string
    lineWidth: number
    labelFill: string
    shadowColor: string
    shadowBlur: number
    shadowOffsetY: number
  }
}

export type GraphRendererMeasurements = {
  viewportWidth: number
  viewportHeight: number
  fontFamily: string
  edgeStroke: string
  edgeLabelColor: string
  edgeLabelSize?: number
  edgeWidth?: number
  edgeOpacity?: number
  dagRankGap?: number
}

export type KnowledgeGraphConfigInput = KnowledgeGraphRendererProps & GraphRendererMeasurements & {
  container: HTMLDivElement
  isDarkTheme: boolean
}

type G6GraphOptions = ConstructorParameters<typeof G6Graph>[0]

export function getGraphNodeState(
  node: GraphNode,
  highlighted: ReadonlySet<string>,
  selectedGraphNodeId: string | null,
  isSoft: boolean,
): GraphNodeState {
  const visualNode = node as VisualGraphNode
  const isHighlighted = highlighted.has(node.id) || highlighted.has(`node-${node.node_id}`)
  const isSelected = selectedGraphNodeId === node.id || selectedGraphNodeId === `node-${node.node_id}`
  const isActive = Boolean(visualNode.central || isHighlighted || isSelected)
  const theme = createGraphNodeTheme(node.type, {
    active: isActive,
    central: visualNode.central,
    soft: isSoft,
  })

  return {
    isActive,
    style: {
      fill: theme.nodeFill,
      stroke: theme.nodeStroke,
      lineWidth: theme.lineWidth,
      labelFill: theme.labelFill,
      shadowColor: theme.shadowColor,
      shadowBlur: theme.shadowBlur,
      shadowOffsetY: theme.shadowOffsetY,
    },
  }
}

export function getGraphEdgeLabelText(edge: GraphEdge, isDarkTheme: boolean) {
  const label = createGraphEdgeStyle({
    relationType: edge.relation_type,
    isDarkTheme,
    showLabel: true,
  }).labelText

  if (!label) return ''
  return edge.label && edge.label !== edge.relation_type && edge.label !== `${label}关系`
    ? edge.label
    : label
}

export function shouldShowGraphEdgeLabel(
  edge: GraphEdge,
  props: Pick<KnowledgeGraphRendererProps, 'selectedNodeId' | 'appearance'>,
  hoveredEdgeId: string | null,
) {
  const selectedGraphNodeId = props.selectedNodeId ? `node-${props.selectedNodeId}` : null
  const selectedEdge = Boolean(
    selectedGraphNodeId
    && (edge.source === selectedGraphNodeId || edge.target === selectedGraphNodeId),
  )

  return props.appearance !== 'soft'
    && (edge.id === hoveredEdgeId || selectedEdge)
}

export function shouldCapAutomaticZoom(
  layoutMode: KnowledgeGraphRendererProps['layoutMode'],
  appearance: KnowledgeGraphRendererProps['appearance'],
) {
  return layoutMode !== 'preset' && (!appearance || appearance === 'default')
}

export function getGraphLayoutType(
  layoutMode: KnowledgeGraphRendererProps['layoutMode'],
): G6LayoutType | null {
  switch (layoutMode) {
    case 'preset':
      return null
    case 'force':
    case 'd3-force':
      return 'd3-force'
    case 'circular':
      return 'circular'
    case 'radial':
      return 'radial'
    default:
      return 'antv-dagre'
  }
}

export function createKnowledgeGraphConfig(input: KnowledgeGraphConfigInput): G6GraphOptions {
  const {
    nodes,
    edges,
    layoutMode,
    appearance,
    interactive,
    selectedNodeId,
    highlightedNodeIds,
    isDarkTheme,
    viewportWidth: measuredWidth,
    viewportHeight: measuredHeight,
    fontFamily,
    edgeStroke,
    edgeLabelColor,
    edgeLabelSize,
    edgeWidth,
    edgeOpacity,
    dagRankGap,
    container,
  } = input
  const isPreset = layoutMode === 'preset'
  const isSoft = appearance === 'soft' || appearance === 'cluster'
  const selectedGraphNodeId = selectedNodeId ? `node-${selectedNodeId}` : null
  const highlighted = new Set((highlightedNodeIds || []).map((id) => `node-${id}`))
  const viewportWidth = measuredWidth || graphDesign.layoutReferenceWidth
  const viewportHeight = measuredHeight || 560
  const capAutomaticZoom = shouldCapAutomaticZoom(layoutMode, appearance)
  const dagreHorizontal = viewportWidth / viewportHeight >= 1.8
  const viewportScale = Math.min(1, Math.max(0.62, viewportWidth / graphDesign.layoutReferenceWidth))
  const viewportPadding = viewportWidth < graphDesign.compactViewportWidth
    ? graphDesign.compactViewportPadding
    : Math.round(graphDesign.viewportPadding * viewportScale)
  const circularRadius = Math.max(
    graphDesign.minCircularRadius,
    Math.round(graphDesign.circularRadius * viewportScale),
  )
  const initialPositions = isPreset
    ? new Map<string, { x: number; y: number }>()
    : computeSmartInitialLayout(nodes, edges, viewportWidth / 2, viewportHeight / 2)
  const nodeSizeById = new Map<string, [number, number]>()
  nodes.forEach((node) => {
    nodeSizeById.set(node.id, graphNodePillSize(node.label || '知识点'))
  })

  return {
    container,
    padding: viewportPadding,
    data: {
      nodes: nodes.map((node) => {
        const visualNode = node as VisualGraphNode
        const { isActive, style: stateStyle } = getGraphNodeState(
          node,
          highlighted,
          selectedGraphNodeId,
          isSoft,
        )
        const labelText = node.label || '知识点'
        const initialPosition = initialPositions.get(node.id)

        return {
          id: node.id,
          type: 'rect',
          data: node,
          style: {
            labelText,
            x: isPreset ? visualNode.x : (layoutMode === 'force' ? initialPosition?.x : undefined),
            y: isPreset ? visualNode.y : (layoutMode === 'force' ? initialPosition?.y : undefined),
            size: isPreset
              ? visualNode.size || [graphDesign.presetNodeWidth, graphDesign.presetNodeHeight]
              : nodeSizeById.get(node.id) || [120, 36],
            radius: isPreset
              ? (visualNode.central ? graphDesign.presetCenterNodeRadius : graphDesign.presetNodeRadius)
              : 13,
            ...stateStyle,
            labelFontFamily: fontFamily,
            labelFontSize: graphDesign.labelSize,
            labelFontWeight: visualNode.central || isActive ? 700 : 600,
            labelPlacement: 'center',
            labelOffsetY: graphDesign.labelOpticalOffsetY,
            labelTextAlign: 'center',
            labelTextBaseline: 'middle',
            labelZIndex: 3,
            labelBackgroundFill: 'transparent',
            labelBackgroundRadius: 0,
            labelBackgroundPadding: [0, 0, 0, 0],
          },
        }
      }),
      edges: edges.map((edge) => {
        const visualEdge = edge as VisualGraphEdge
        const selectedEdge = Boolean(
          selectedGraphNodeId
          && (edge.source === selectedGraphNodeId || edge.target === selectedGraphNodeId),
        )
        const isDagre = layoutMode === 'antv-dagre' || !layoutMode
        const edgeStyle = createGraphEdgeStyle({
          relationType: edge.relation_type,
          isDarkTheme,
          selected: selectedEdge,
          lineWidth: visualEdge.lineWidth,
          showLabel: appearance !== 'soft' && selectedEdge,
        })
        const visibleEdgeStyle = {
          ...edgeStyle,
          stroke: selectedEdge ? edgeStyle.stroke : edgeStroke || edgeStyle.stroke,
          lineWidth: edgeWidth ?? edgeStyle.lineWidth,
          opacity: edgeOpacity ?? edgeStyle.opacity,
          labelFill: selectedEdge ? edgeStyle.labelFill : edgeLabelColor || edgeStyle.labelFill,
          labelFontSize: edgeLabelSize ?? edgeStyle.labelFontSize,
        }

        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: isDagre ? (dagreHorizontal ? 'cubic-horizontal' : 'cubic-vertical') : 'line',
          data: edge,
          style: {
            ...visibleEdgeStyle,
            labelText: shouldShowGraphEdgeLabel(edge, input, null) ? getGraphEdgeLabelText(edge, isDarkTheme) : '',
            labelFontFamily: fontFamily,
          },
        }
      }),
    },
    behaviors: interactive ? [
      'drag-canvas',
      'drag-element',
      'hover-activate',
      // G6 only fires a wheel zoom when the held modifier keys exactly match `trigger`,
      // so Ctrl and ⌘ each need their own binding; the keyless one serves trackpad pinch
      // (browsers report it as a wheel event with ctrlKey and no key held).
      { key: 'zoom-canvas-ctrl', type: 'zoom-canvas', trigger: ['Control'], sensitivity: 0.5, preventDefault: false },
      { key: 'zoom-canvas-meta', type: 'zoom-canvas', trigger: ['Meta'], sensitivity: 0.5, preventDefault: false },
      {
        key: 'zoom-canvas',
        type: 'zoom-canvas',
        sensitivity: 0.5,
        enable: (event: unknown) => {
          const currentEvent = event as {
            ctrlKey?: boolean
            metaKey?: boolean
            scale?: number
            type?: string
          }
          return Boolean(
            currentEvent?.ctrlKey
            || currentEvent?.metaKey
            || currentEvent?.scale
            || currentEvent?.type === 'pinch',
          )
        },
        preventDefault: false,
      },
    ] : [],
    ...(isPreset ? {} : {
      layout: layoutMode === 'circular'
        ? {
          type: 'circular',
          preventOverlap: true,
          nodeSize: [110, 34],
          radius: circularRadius,
        }
        : layoutMode === 'radial'
          ? {
            type: 'radial',
            unitRadius: 160,
            preventOverlap: true,
            maxIteration: 100,
            maxPreventOverlapIteration: 50,
            nodeSize: [110, 34],
          }
          : layoutMode === 'force'
            ? {
              type: 'd3-force',
              center: [viewportWidth / 2, viewportHeight / 2],
              link: {
                distance: 110,
                strength: 0.6,
              },
              manyBody: {
                strength: -450,
                distanceMin: 40,
                distanceMax: 400,
              },
              collide: {
                radius: 48,
                strength: 0.95,
                iterations: 4,
              },
              alphaDecay: 0.05,
              velocityDecay: 0.55,
            }
            : {
              type: 'antv-dagre',
              rankdir: dagreHorizontal ? 'LR' : 'TB',
              nodesep: graphDesign.dagNodeGap,
              ranksep: capAutomaticZoom ? (dagRankGap ?? graphDesign.dagRankGap) : graphDesign.dagRankGap,
              controlPoints: false,
              nodeSize: (node) => nodeSizeById.get(node.id) || [120, 36],
            },
    }),
    animation: false,
  }
}
