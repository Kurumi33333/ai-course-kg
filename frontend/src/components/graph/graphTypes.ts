import type { GraphEdge, GraphNode } from '../../types'
import type { G6LayoutType } from '../../vendor/g6Runtime'

export type KnowledgeGraphLayoutMode = G6LayoutType | 'force' | 'preset'
export type GraphLayoutMode = Extract<KnowledgeGraphLayoutMode, 'force' | 'antv-dagre' | 'radial' | 'circular'>
export type KnowledgeGraphAppearance = 'default' | 'soft' | 'cluster'

export type KnowledgeGraphRendererProps = {
  nodes: GraphNode[]
  edges: GraphEdge[]
  highlightedNodeIds?: number[]
  layoutMode?: KnowledgeGraphLayoutMode
  appearance?: KnowledgeGraphAppearance
  interactive?: boolean
  selectedNodeId?: number | null
}

export type KnowledgeGraphRendererEvents = {
  nodeClick: (nodeId: number) => void
  edgeClick: (relationId: number) => void
  canvasClick: () => void
}

export type GraphSelectOption = {
  value: string
  label: string
}
