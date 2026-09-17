import type { KnowledgeNode } from '../../types'

export type GraphLayoutMode = 'force' | 'antv-dagre' | 'radial' | 'circular'

export type GraphSelectOption = {
  value: string
  label: string
}

export type GraphNodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
  related?: KnowledgeNode[]
  contains?: KnowledgeNode[]
  contained_by?: KnowledgeNode[]
}
