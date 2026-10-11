// Generated from backend domain vocabularies. Do not edit by hand.
export const knowledgeNodeTypes = [
  "概念",
  "算法",
  "模型",
  "应用",
  "章节"
] as const
export type KnowledgeNodeType = (typeof knowledgeNodeTypes)[number]
export const knowledgeRelationTypes = [
  "包含关系",
  "前置关系",
  "相关关系",
  "应用关系"
] as const
export type KnowledgeRelationType = (typeof knowledgeRelationTypes)[number]
export const extractionModes = [
  "local",
  "llm",
  "hybrid"
] as const
export type ExtractionMode = (typeof extractionModes)[number]
export const defaultExtractionMode = "hybrid" satisfies ExtractionMode
export const roles = [
  "user",
  "admin"
] as const
export const candidateStatusValues = {
  "pending": "pending",
  "accepted": "accepted",
  "rejected": "rejected",
  "edited": "edited"
} as const
export const extractionTaskStatusValues = {
  "pending": "pending",
  "running": "running",
  "completed": "completed",
  "failed": "failed"
} as const
export const resourceParseStatusValues = {
  "pending": "pending",
  "parsed": "parsed",
  "failed": "failed",
  "completed": "completed"
} as const
