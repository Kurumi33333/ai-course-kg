import type { components } from './api.generated'
import { extractionTaskStatusValues } from './backendVocabulary.generated'
export { defaultExtractionMode, extractionModes, extractionTaskStatusValues } from './backendVocabulary.generated'
export type { ExtractionMode } from './backendVocabulary.generated'

type ApiExtractionTask = components['schemas']['ExtractionTaskRead']

export type ExtractionTaskStatus = ApiExtractionTask['status']

export const extractionTaskStatuses = Object.values(extractionTaskStatusValues) satisfies ExtractionTaskStatus[]

export type ExtractionTask = ApiExtractionTask

export type LlmStatus = components['schemas']['LLMStatus']
export type LlmTestResult = components['schemas']['LLMTestResult']
