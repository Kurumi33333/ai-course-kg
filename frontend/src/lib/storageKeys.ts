export const STORAGE_KEYS = {
  authToken: 'kg_token',
  currentCourseId: 'kg.currentCourseId',
  recentSearches: 'kg_recent_searches',
} as const

export function learningPathStorageKey(
  courseId: number | null | undefined,
  nodeId: number | null | undefined,
) {
  return `kg-learning-path:${courseId ?? 'unknown'}:${nodeId ?? 'unknown'}`
}
