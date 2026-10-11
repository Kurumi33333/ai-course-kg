import { describe, expect, it } from 'vitest'
import { graphNodePillSize } from '../../lib/graphLayout'
import type { GraphEdge, GraphNode } from '../../types'
import {
  createKnowledgeGraphConfig,
  getGraphNodeState,
  shouldShowGraphEdgeLabel,
  type KnowledgeGraphConfigInput,
} from './graphConfig'

const nodes: GraphNode[] = [
  { id: 'node-1', node_id: 1, label: '神经网络', type: '概念' },
  { id: 'node-2', node_id: 2, label: '深度学习', type: '算法' },
]

const edge: GraphEdge = {
  id: 'edge-1',
  source: 'node-1',
  target: 'node-2',
  relation_id: 1,
  relation_type: '前置关系',
  label: '前置关系',
}

function createInput(overrides: Partial<KnowledgeGraphConfigInput> = {}): KnowledgeGraphConfigInput {
  return {
    container: document.createElement('div'),
    nodes,
    edges: [],
    layoutMode: 'antv-dagre',
    appearance: 'default',
    interactive: true,
    isDarkTheme: false,
    viewportWidth: 900,
    viewportHeight: 600,
    fontFamily: 'sans-serif',
    edgeStroke: '',
    edgeLabelColor: '',
    ...overrides,
  }
}

describe('createKnowledgeGraphConfig', () => {
  it('keeps preset positions and dimensions and omits an automatic layout', () => {
    const presetNode = {
      ...nodes[0]!,
      x: 42,
      y: 86,
      size: [190, 58] as [number, number],
      central: true,
    }
    const config = createKnowledgeGraphConfig(createInput({
      nodes: [presetNode],
      layoutMode: 'preset',
    }))
    const style = config.data?.nodes?.[0]?.style as Record<string, unknown>

    expect(config.layout).toBeUndefined()
    expect(style.x).toBe(42)
    expect(style.y).toBe(86)
    expect(style.size).toEqual([190, 58])
  })

  it('uses the selected layout and the rendered pill size for Dagre', () => {
    const dagre = createKnowledgeGraphConfig(createInput())
    const dagreLayout = dagre.layout as { type: string; nodeSize: (node: { id: string }) => [number, number] }
    const force = createKnowledgeGraphConfig(createInput({ layoutMode: 'force' }))
    const forceLayout = force.layout as { type: string }

    expect(dagreLayout.type).toBe('antv-dagre')
    expect(dagreLayout.nodeSize({ id: nodes[0]!.id })).toEqual(graphNodePillSize(nodes[0]!.label))
    expect(forceLayout.type).toBe('d3-force')
  })

  it('keeps node emphasis and edge labels tied to selection and appearance', () => {
    const selectedNode = getGraphNodeState(nodes[0]!, new Set(), 'node-1', false)
    const highlightedNode = getGraphNodeState(nodes[1]!, new Set(['node-2']), null, false)
    const selectedConfig = createKnowledgeGraphConfig(createInput({
      edges: [edge],
      selectedNodeId: 1,
    }))
    const softConfig = createKnowledgeGraphConfig(createInput({
      edges: [edge],
      selectedNodeId: 1,
      appearance: 'soft',
    }))
    const selectedEdgeStyle = selectedConfig.data?.edges?.[0]?.style as Record<string, unknown>
    const softEdgeStyle = softConfig.data?.edges?.[0]?.style as Record<string, unknown>

    expect(selectedNode.isActive).toBe(true)
    expect(highlightedNode.isActive).toBe(true)
    expect(selectedEdgeStyle.labelText).toBe('前置')
    expect(softEdgeStyle.labelText).toBe('')
    expect(shouldShowGraphEdgeLabel(edge, { selectedNodeId: null, appearance: 'default' }, 'edge-1')).toBe(true)
  })
})
