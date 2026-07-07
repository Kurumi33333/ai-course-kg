export const uiConfig = {
  searchDebounceMs: 300,
  defaultPageSize: 20,
  reviewPageSize: 50,
  graphMaxNodes: 500,
  learningPathMaxDepth: 5,
  bulkAcceptMinConfidence: 0.85,
} as const

export const statusTone = {
  pending: 'warning',
  running: 'info',
  completed: 'success',
  failed: 'danger',
  accepted: 'success',
  edited: 'info',
  rejected: 'danger',
  admin: 'info',
  user: 'muted',
} as const
