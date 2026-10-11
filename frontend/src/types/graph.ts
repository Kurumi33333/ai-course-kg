import type { components } from './api.generated'

export type NodePayload = components['schemas']['NodePayload']

type ApiKnowledgeNode = components['schemas']['NodeRead']

export type KnowledgeNode = ApiKnowledgeNode

type ApiNodeDetail = components['schemas']['NodeDetail']

export type GraphNodeDetail = ApiNodeDetail

export type GraphNode = components['schemas']['GraphNode']

export type GraphEdge = components['schemas']['GraphEdge']

export type GraphResponse = components['schemas']['GraphResponse']

export type LearningPathResponse = components['schemas']['LearningPathResponse']
