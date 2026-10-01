import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { graphDesign } from '../design/tokens'
import { readMotionSeconds } from '../design/motion'
import { useReducedMotion } from './useReducedMotion'
import type { GraphEdge, GraphNode } from '../types'
import { CanvasEvent, EdgeEvent, Graph, NodeEvent } from '../vendor/g6Runtime'
import { createGraphEdgeStyle, createGraphNodeTheme } from '../components/graph/graphTheme'

export type KnowledgeGraphRendererProps = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: 'circular' | 'force' | 'preset' | 'd3-force' | 'antv-dagre' | 'radial'
  appearance?: 'default' | 'soft' | 'cluster'
  showEdgeLabels?: boolean
  interactive?: boolean
  selectedNodeId?: number | null
}

export type KnowledgeGraphRendererEvents = {
  nodeClick: (nodeId: number) => void
  edgeClick: (relationId: number) => void
  canvasClick: () => void
}

type VisualGraphNode = GraphNode & {
  x?: number
  y?: number
  color?: string
  size?: [number, number]
  central?: boolean
}

type VisualGraphEdge = GraphEdge & { lineWidth?: number }

function readCssNumber(style: CSSStyleDeclaration, token: string) {
  const value = Number.parseFloat(style.getPropertyValue(token))
  return Number.isFinite(value) ? value : undefined
}

function viewportAnimation(reduced: boolean) {
  return reduced ? false : {
    duration: readMotionSeconds('--motion-duration-fast') * 1000,
    easing: getComputedStyle(document.documentElement).getPropertyValue('--motion-ease-out').trim(),
  }
}

async function fitGraphView(instance: Graph | null, capZoom = false, reduced = false) {
  if (!instance) return
  try {
    await instance.fitView(undefined, viewportAnimation(reduced))
    if (instance.destroyed) return
    if (
      capZoom
      && typeof instance.getZoom === 'function'
      && typeof instance.zoomTo === 'function'
      && instance.getZoom() > 1
    ) {
      await instance.zoomTo(1, viewportAnimation(reduced))
      if (instance.destroyed) return
    }
    await instance.fitCenter(viewportAnimation(reduced))
  } catch (error) {
    if (!instance.destroyed) throw error
  }
}

function computeSmartInitialLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
  cx: number,
  cy: number,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  if (!nodes.length) return positions

  const adj = new Map<string, string[]>()
  nodes.forEach((node) => adj.set(node.id, []))
  edges.forEach((edge) => {
    adj.get(edge.source)?.push(edge.target)
    adj.get(edge.target)?.push(edge.source)
  })

  const visited = new Set<string>()
  const components: string[][] = []
  nodes.forEach((node) => {
    if (visited.has(node.id)) return
    const component: string[] = []
    const queue = [node.id]
    visited.add(node.id)
    while (queue.length) {
      const current = queue.shift()!
      component.push(current)
      for (const neighbor of adj.get(current) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor)
          queue.push(neighbor)
        }
      }
    }
    components.push(component)
  })

  components.sort((a, b) => b.length - a.length)

  const mainComponent = components[0] || []
  const rootId = mainComponent.find((id) => {
    const node = nodes.find((item) => item.id === id) as VisualGraphNode | undefined
    return node?.central || (adj.get(id)?.length || 0) >= 3
  }) || mainComponent[0]

  const levels = new Map<string, number>()
  levels.set(rootId, 0)
  const bfsQueue = [rootId]
  const inMain = new Set(mainComponent)
  while (bfsQueue.length) {
    const current = bfsQueue.shift()!
    const level = levels.get(current)!
    for (const neighbor of adj.get(current) || []) {
      if (inMain.has(neighbor) && !levels.has(neighbor)) {
        levels.set(neighbor, level + 1)
        bfsQueue.push(neighbor)
      }
    }
  }

  const byLevel = new Map<number, string[]>()
  mainComponent.forEach((id) => {
    const level = levels.get(id) ?? 1
    if (!byLevel.has(level)) byLevel.set(level, [])
    byLevel.get(level)!.push(id)
  })

  positions.set(rootId, { x: cx, y: cy })

  const radiusPerLevel = [0, 135, 230, 315, 390]
  byLevel.forEach((nodeIds, level) => {
    if (level === 0) return
    const radius = radiusPerLevel[Math.min(level, radiusPerLevel.length - 1)]
    const count = nodeIds.length
    nodeIds.forEach((id, index) => {
      const angle = (2 * Math.PI * index) / count - Math.PI / 2
      positions.set(id, {
        x: cx + radius * Math.cos(angle) * 1.18,
        y: cy + radius * Math.sin(angle) * 0.88,
      })
    })
  })

  let satelliteAngle = Math.PI * 0.42
  for (let componentIndex = 1; componentIndex < components.length; componentIndex += 1) {
    const component = components[componentIndex]
    const satelliteDistance = 250 + (componentIndex - 1) * 80
    const satelliteCenterX = cx + satelliteDistance * Math.cos(satelliteAngle) * 1.12
    const satelliteCenterY = cy + satelliteDistance * Math.sin(satelliteAngle) * 0.88
    satelliteAngle += 0.65

    component.forEach((id, index) => {
      const angle = (2 * Math.PI * index) / component.length
      const radius = component.length === 1 ? 0 : 50
      positions.set(id, {
        x: satelliteCenterX + radius * Math.cos(angle) * 1.1,
        y: satelliteCenterY + radius * Math.sin(angle) * 0.85,
      })
    })
  }

  return positions
}

export function useKnowledgeGraphRenderer(
  props: KnowledgeGraphRendererProps,
  isDark: Ref<boolean>,
  container: Ref<HTMLDivElement | null>,
  events: KnowledgeGraphRendererEvents,
) {
  const reducedMotion = useReducedMotion()

  const showZoomHint = ref(false)
  let zoomHintTimer: ReturnType<typeof setTimeout> | null = null
  let graph: Graph | null = null
  let renderVersion = 0
  let resizeObserver: ResizeObserver | null = null
  let resizeFrame: number | null = null

  function onWheel(event: WheelEvent) {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault()
    } else if (props.interactive) {
      showZoomHint.value = true
      if (zoomHintTimer) clearTimeout(zoomHintTimer)
      zoomHintTimer = setTimeout(() => {
        showZoomHint.value = false
      }, 1500)
    }
  }

  function removeCanvasTabStops() {
    container.value?.querySelectorAll<HTMLElement>('[tabindex]').forEach((element) => {
      if (!element.closest('.knowledge-graph-accessible-list')) element.removeAttribute('tabindex')
    })
  }

  async function renderGraph() {
    const version = ++renderVersion
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    if (!container.value || !container.value.isConnected || version !== renderVersion) return
    graph?.destroy()
    const computedStyles = getComputedStyle(container.value)
    const fontFamily = computedStyles.getPropertyValue('--swiss-font-text').trim() || 'sans-serif'
    const headingFontFamily = computedStyles.getPropertyValue('--swiss-font-serif').trim() || 'serif'
    const edgeStroke = computedStyles.getPropertyValue('--kg-graph-edge-stroke').trim()
    const edgeLabelColor = computedStyles.getPropertyValue('--kg-graph-edge-label-color').trim()
    const edgeLabelSize = readCssNumber(computedStyles, '--kg-graph-edge-label-size')
    const edgeWidth = readCssNumber(computedStyles, '--kg-graph-edge-width')
    const edgeOpacity = readCssNumber(computedStyles, '--kg-graph-edge-opacity')
    const dagRankGap = readCssNumber(computedStyles, '--kg-graph-dag-rank-gap') ?? graphDesign.dagRankGap
    const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
    const selectedGraphNodeId = props.selectedNodeId ? `node-${props.selectedNodeId}` : null
    const isPreset = props.layoutMode === 'preset'
    const isSoft = props.appearance === 'soft' || props.appearance === 'cluster'
    const viewportWidth = container.value.clientWidth || graphDesign.layoutReferenceWidth
    const viewportHeight = container.value.clientHeight || 560
    const capAutomaticZoom = !isPreset && (!props.appearance || props.appearance === 'default')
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
      : computeSmartInitialLayout(props.nodes, props.edges, viewportWidth / 2, viewportHeight / 2)
    const localGraph = new Graph({
      container: container.value,
      padding: viewportPadding,
      data: {
        nodes: props.nodes.map((node) => {
          const visualNode = node as VisualGraphNode
          const isHighlighted = highlighted.has(node.id) || highlighted.has(`node-${node.node_id}`)
          const isSelected = selectedGraphNodeId === node.id || selectedGraphNodeId === `node-${node.node_id}`
          const isCentralOrActive = visualNode.central || isHighlighted || isSelected
          const categoryTheme = createGraphNodeTheme(node.type, isDark.value, {
            active: isCentralOrActive,
            central: visualNode.central,
            soft: isSoft,
          })
          const labelText = node.label || '知识点'
          const charLength = [...labelText].length
          const pillWidth = Math.max(96, Math.min(168, charLength * 14 + 36))
          const pillHeight = 36
          const initialPosition = initialPositions.get(node.id)

          return {
            id: node.id,
            type: 'rect',
            data: node,
            style: {
              labelText,
              x: isPreset ? visualNode.x : (props.layoutMode === 'force' ? initialPosition?.x : undefined),
              y: isPreset ? visualNode.y : (props.layoutMode === 'force' ? initialPosition?.y : undefined),
              size: isPreset
                ? visualNode.size || [graphDesign.presetNodeWidth, graphDesign.presetNodeHeight]
                : [pillWidth, pillHeight],
              radius: isPreset
                ? (visualNode.central ? graphDesign.presetCenterNodeRadius : graphDesign.presetNodeRadius)
                : 18,
              fill: categoryTheme.nodeFill,
              stroke: categoryTheme.nodeStroke,
              lineWidth: categoryTheme.lineWidth,
              labelFill: categoryTheme.labelFill,
              labelFontFamily: headingFontFamily,
              labelFontSize: graphDesign.labelSize,
              labelFontWeight: visualNode.central || isCentralOrActive ? 700 : 600,
              labelPlacement: 'center',
              labelOffsetY: graphDesign.labelOpticalOffsetY,
              labelTextAlign: 'center',
              labelTextBaseline: 'middle',
              labelZIndex: 3,
              labelBackgroundFill: 'transparent',
              labelBackgroundRadius: 0,
              labelBackgroundPadding: [0, 0, 0, 0],
              shadowColor: categoryTheme.shadowColor,
              shadowBlur: categoryTheme.shadowBlur,
              shadowOffsetY: categoryTheme.shadowOffsetY,
            },
          }
        }),
        edges: props.edges.map((edge) => {
          const visualEdge = edge as VisualGraphEdge
          const selectedEdge = Boolean(
            selectedGraphNodeId
            && (edge.source === selectedGraphNodeId || edge.target === selectedGraphNodeId),
          )
          const isDagre = props.layoutMode === 'antv-dagre' || !props.layoutMode
          const edgeStyle = createGraphEdgeStyle({
            relationType: edge.relation_type,
            isDarkTheme: isDark.value,
            selected: selectedEdge,
            lineWidth: visualEdge.lineWidth,
            showLabel: props.appearance !== 'soft' && (props.showEdgeLabels || selectedEdge),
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
            type: isDagre ? 'cubic-horizontal' : 'line',
            data: edge,
            style: {
              ...visibleEdgeStyle,
              labelText: edgeStyle.labelText
                ? (edge.label && edge.label !== edge.relation_type && edge.label !== `${edgeStyle.labelText}关系`
                    ? edge.label
                    : edgeStyle.labelText)
                : '',
              labelFontFamily: fontFamily,
            },
          }
        }),
      },
      behaviors: props.interactive ? [
        'drag-canvas',
        'drag-element',
        'hover-activate',
        {
          key: 'zoom-canvas',
          type: 'zoom-canvas',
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
        layout: props.layoutMode === 'circular'
          ? {
            type: 'circular',
            preventOverlap: true,
            nodeSize: [120, 40],
            radius: circularRadius,
          }
          : props.layoutMode === 'radial'
            ? {
              type: 'radial',
              unitRadius: 160,
              preventOverlap: true,
              nodeSize: [120, 40],
            }
            : props.layoutMode === 'force'
              ? {
                type: 'd3-force',
                center: [viewportWidth / 2, viewportHeight / 2],
                link: {
                  distance: 140,
                  strength: 0.6,
                },
                manyBody: {
                  strength: -300,
                  distanceMin: 40,
                  distanceMax: 400,
                },
                collide: {
                  radius: 60,
                  strength: 0.95,
                  iterations: 4,
                },
                alphaDecay: 0.05,
                velocityDecay: 0.55,
              }
              : {
                type: 'antv-dagre',
                rankdir: 'LR',
                nodesep: graphDesign.dagNodeGap,
                ranksep: capAutomaticZoom ? dagRankGap : graphDesign.dagRankGap,
                controlPoints: true,
                nodeSize: [120, 36],
              },
      }),
      animation: false,
    })
    graph = localGraph
    await localGraph.render()
    if (version !== renderVersion) {
      localGraph.destroy()
      return
    }
    await fitGraphView(localGraph, capAutomaticZoom, reducedMotion.value)
    if (version !== renderVersion) {
      localGraph.destroy()
      return
    }
    if (props.appearance === 'cluster') await localGraph.translateBy([0, graphDesign.clusterViewportOffsetY], false)
    if (version !== renderVersion) {
      localGraph.destroy()
      return
    }
    removeCanvasTabStops()
    if (props.interactive) {
      localGraph.on(NodeEvent.CLICK, (event) => {
        const target = (event as unknown as { target?: { id?: string } }).target
        const id = String(target?.id || '')
        const node = props.nodes.find((item) => item.id === id)
        if (node) events.nodeClick(node.node_id)
      })
      localGraph.on(EdgeEvent.CLICK, (event) => {
        const target = (event as unknown as { target?: { id?: string } }).target
        const id = String(target?.id || '')
        const edge = props.edges.find((item) => item.id === id)
        if (edge) events.edgeClick(edge.relation_id)
      })
      localGraph.on(CanvasEvent.CLICK, () => {
        events.canvasClick()
      })
    }
  }

  function zoomIn() {
    void graph?.zoomBy(1.16, viewportAnimation(reducedMotion.value))
  }

  function zoomOut() {
    void graph?.zoomBy(0.86, viewportAnimation(reducedMotion.value))
  }

  function fitView() {
    void fitGraphView(graph, props.layoutMode !== 'preset' && (!props.appearance || props.appearance === 'default'), reducedMotion.value)
  }

  function focusNode(nodeId: number) {
    if (!graph) return
    const id = `node-${nodeId}`
    const currentGraph = graph as unknown as {
      focusElement?: (elementId: string, options?: unknown) => void
    }
    if (typeof currentGraph.focusElement === 'function') {
      currentGraph.focusElement(id, {
        animation: reducedMotion.value ? false : {
          duration: readMotionSeconds('--motion-duration-slow') * 1000,
          easing: getComputedStyle(document.documentElement).getPropertyValue('--motion-ease-out').trim(),
        },
      })
    }
  }

  watch(() => [
    props.nodes,
    props.edges,
    props.highlightedNodeIds,
    props.layoutMode,
    props.appearance,
    props.showEdgeLabels,
    isDark.value,
  ], () => {
    void renderGraph()
  }, { deep: true })

  onMounted(() => {
    if (typeof ResizeObserver !== 'undefined' && container.value) {
      resizeObserver = new ResizeObserver(() => {
        if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = null
          if (graph && container.value) {
            const width = container.value.clientWidth
            const height = container.value.clientHeight
            if (width > 0 && height > 0) {
              graph.setSize(width, height)
              void fitGraphView(graph, props.layoutMode !== 'preset' && (!props.appearance || props.appearance === 'default'), reducedMotion.value)
              return
            }
          }
          void renderGraph()
        })
      })
      resizeObserver.observe(container.value)
    }
    container.value?.addEventListener('wheel', onWheel, { passive: false })
    void renderGraph()
  })

  onBeforeUnmount(() => {
    renderVersion += 1
    if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
    resizeFrame = null
    resizeObserver?.disconnect()
    resizeObserver = null
    container.value?.removeEventListener('wheel', onWheel)
    if (zoomHintTimer) {
      clearTimeout(zoomHintTimer)
      zoomHintTimer = null
    }
    graph?.destroy()
    graph = null
  })

  return {
    showZoomHint,
    zoomIn,
    zoomOut,
    fitView,
    focusNode,
  }
}
