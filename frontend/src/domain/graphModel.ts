import type { GraphEdge, GraphNode, GraphNodeDetail } from '../types'

export { knowledgeNodeTypes, knowledgeRelationTypes } from '../types/backendVocabulary.generated'
export type { KnowledgeNodeType, KnowledgeRelationType } from '../types/backendVocabulary.generated'

export type RelatedGraphNode = {
  id: number
  name: string
  type: string
}

export function getRelatedGraphNodes(
  selectedNode: GraphNode | null,
  selectedNodeDetail: GraphNodeDetail | null,
  edges: GraphEdge[],
  nodes: GraphNode[],
): RelatedGraphNode[] {
  const currentNodeId = selectedNodeDetail?.id ?? selectedNode?.node_id
  const detailRelations = selectedNodeDetail
    ? [
        selectedNodeDetail.related,
        selectedNodeDetail.prerequisites,
        selectedNodeDetail.successors,
        selectedNodeDetail.applications,
        selectedNodeDetail.contains,
        selectedNodeDetail.contained_by,
      ].flatMap((items) => items ?? [])
    : []
  const unique = new Map<number, RelatedGraphNode>()

  for (const node of detailRelations) {
    if (node.id !== currentNodeId && !unique.has(node.id)) {
      unique.set(node.id, { id: node.id, name: node.name, type: node.type })
    }
  }

  if (unique.size === 0 && selectedNode) {
    const selectedIds = new Set([selectedNode.id, String(selectedNode.node_id)])

    for (const edge of edges) {
      const relatedId = selectedIds.has(edge.source)
        ? edge.target
        : selectedIds.has(edge.target)
          ? edge.source
          : null
      if (!relatedId) continue

      const related = nodes.find((node) => node.id === relatedId || String(node.node_id) === relatedId)
      if (related && related.node_id !== selectedNode.node_id && !unique.has(related.node_id)) {
        unique.set(related.node_id, {
          id: related.node_id,
          name: related.label,
          type: related.type,
        })
      }
    }
  }

  return [...unique.values()]
}
