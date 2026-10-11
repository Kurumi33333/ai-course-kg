import type { Ref } from 'vue'
import {
  CanvasEvent,
  EdgeEvent,
  Graph,
  NodeEvent,
} from '../../vendor/g6Runtime'
import {
  getGraphEdgeLabelText,
  getGraphNodeState,
  shouldShowGraphEdgeLabel,
} from './graphConfig'
import type { KnowledgeGraphRendererEvents, KnowledgeGraphRendererProps } from './graphTypes'

type GraphInteractionOptions = {
  props: KnowledgeGraphRendererProps
  isDark: Ref<boolean>
  getGraph: () => Graph | null
  isGraphReady: () => boolean
  observeGraphTask: (task: Promise<unknown>, instance: Graph) => void
  events: KnowledgeGraphRendererEvents
}

function graphEventTargetId(event: unknown) {
  const target = (event as { target?: { id?: string } } | null)?.target
  return String(target?.id || '')
}

export function useKnowledgeGraphInteractions({
  props,
  isDark,
  getGraph,
  isGraphReady,
  observeGraphTask,
  events,
}: GraphInteractionOptions) {
  let hoveredEdgeId: string | null = null

  function getActiveGraph() {
    const graph = getGraph()
    return graph && isGraphReady() && !graph.destroyed ? graph : null
  }

  function edgeLabelForCurrentState(edge: KnowledgeGraphRendererProps['edges'][number]) {
    return shouldShowGraphEdgeLabel(edge, props, hoveredEdgeId)
      ? getGraphEdgeLabelText(edge, isDark.value)
      : ''
  }

  function updateGraphEdgeLabels(edgeIds: string[] = props.edges.map((edge) => edge.id)) {
    const graph = getActiveGraph()
    if (!graph) return

    const edgesById = new Map(props.edges.map((edge) => [edge.id, edge]))
    const updates = edgeIds.flatMap((id) => {
      const edge = edgesById.get(id)
      return edge
        ? [{ id, style: { labelText: edgeLabelForCurrentState(edge) } }]
        : []
    })
    if (!updates.length) return

    graph.updateEdgeData(updates)
    observeGraphTask(graph.draw(), graph)
  }

  function handleEdgePointerEnter(event: unknown) {
    const id = graphEventTargetId(event)
    if (!id || id === hoveredEdgeId) return

    const previousId = hoveredEdgeId
    hoveredEdgeId = id
    updateGraphEdgeLabels(previousId ? [previousId, id] : [id])
  }

  function handleEdgePointerLeave(event: unknown) {
    const id = graphEventTargetId(event)
    if (!id || id !== hoveredEdgeId) return

    hoveredEdgeId = null
    updateGraphEdgeLabels([id])
  }

  function updateGraphNodeState() {
    const graph = getActiveGraph()
    if (!graph) return

    const highlighted = new Set((props.highlightedNodeIds || []).map((id) => `node-${id}`))
    const selectedGraphNodeId = props.selectedNodeId ? `node-${props.selectedNodeId}` : null
    const isSoft = props.appearance === 'soft' || props.appearance === 'cluster'

    graph.updateNodeData(props.nodes.map((node) => ({
      id: node.id,
      style: getGraphNodeState(node, highlighted, selectedGraphNodeId, isSoft).style,
    })))
    graph.updateEdgeData(props.edges.map((edge) => ({
      id: edge.id,
      style: { labelText: edgeLabelForCurrentState(edge) },
    })))
    observeGraphTask(graph.draw(), graph)
  }

  function bindEvents(graph: Graph) {
    if (!props.interactive) return

    graph.on(EdgeEvent.POINTER_ENTER, handleEdgePointerEnter)
    graph.on(EdgeEvent.POINTER_LEAVE, handleEdgePointerLeave)
    graph.on(NodeEvent.CLICK, (event) => {
      const id = graphEventTargetId(event)
      const node = props.nodes.find((item) => item.id === id)
      if (node) events.nodeClick(node.node_id)
    })
    graph.on(EdgeEvent.CLICK, (event) => {
      const id = graphEventTargetId(event)
      const edge = props.edges.find((item) => item.id === id)
      if (edge) events.edgeClick(edge.relation_id)
    })
    graph.on(CanvasEvent.CLICK, () => events.canvasClick())
  }

  function resetHoveredEdge() {
    hoveredEdgeId = null
  }

  return {
    bindEvents,
    resetHoveredEdge,
    updateGraphNodeState,
  }
}
