import type { components } from './api.generated'
import { resourceParseStatusValues } from './backendVocabulary.generated'
export { resourceParseStatusValues }

type ApiResource = components['schemas']['ResourceRead']

export type ResourceParseStatus = ApiResource['parse_status']

export const resourceParseStatuses = Object.values(resourceParseStatusValues) satisfies ResourceParseStatus[]

export type Resource = ApiResource

type ApiResourceSegment = components['schemas']['SegmentRead']

export type ResourceSegment = ApiResourceSegment
