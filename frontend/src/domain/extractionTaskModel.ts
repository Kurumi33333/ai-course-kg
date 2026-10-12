import {
  extractionTaskStatusValues,
  type ExtractionMode,
  type ExtractionTask,
  type ExtractionTaskStatus,
} from '../types/extraction'

type PendingCandidateCounts = Pick<
  ExtractionTask,
  'pending_candidate_node_count' | 'pending_candidate_relation_count'
>

const extractionModeLabels: Record<ExtractionMode, string> = {
  local: '规则抽取',
  llm: 'AI 抽取',
  hybrid: '混合抽取',
}

export type ExtractionTaskSummary = {
  total: number
  inProgress: number
  completed: number
  failed: number
  pendingCandidates: number
}

export function isExtractionTaskRunning(status: ExtractionTaskStatus | null | undefined) {
  return status === extractionTaskStatusValues.running
}

export function isExtractionTaskCompleted(status: ExtractionTaskStatus | null | undefined) {
  return status === extractionTaskStatusValues.completed
}

export function isExtractionTaskFailed(status: ExtractionTaskStatus | null | undefined) {
  return status === extractionTaskStatusValues.failed
}

export function isExtractionTaskInProgress(status: ExtractionTaskStatus | null | undefined) {
  return status === extractionTaskStatusValues.pending || isExtractionTaskRunning(status)
}

export function isExtractionTaskTerminal(status: ExtractionTaskStatus | null | undefined) {
  return isExtractionTaskCompleted(status) || isExtractionTaskFailed(status)
}

export function pendingCandidateCount(task: PendingCandidateCounts) {
  return (task.pending_candidate_node_count ?? 0) + (task.pending_candidate_relation_count ?? 0)
}

export function hasPendingReviewCandidates(task: PendingCandidateCounts) {
  return pendingCandidateCount(task) > 0
}

export function summarizeExtractionTasks(tasks: readonly ExtractionTask[]): ExtractionTaskSummary {
  return tasks.reduce<ExtractionTaskSummary>((summary, task) => {
    if (isExtractionTaskInProgress(task.status)) summary.inProgress += 1
    if (isExtractionTaskCompleted(task.status)) summary.completed += 1
    if (isExtractionTaskFailed(task.status)) summary.failed += 1
    summary.pendingCandidates += pendingCandidateCount(task)
    return summary
  }, {
    total: tasks.length,
    inProgress: 0,
    completed: 0,
    failed: 0,
    pendingCandidates: 0,
  })
}

export function extractionTaskStatusLabel(
  status: ExtractionTaskStatus,
  runningLabel = '抽取中',
) {
  if (isExtractionTaskRunning(status)) return runningLabel
  if (status === extractionTaskStatusValues.pending) return '排队中'
  if (isExtractionTaskCompleted(status)) return '已完成'
  return '失败'
}

export function extractionTaskReviewStatusLabel(
  task: ExtractionTask,
  runningLabel = '抽取中',
) {
  if (isExtractionTaskFailed(task.status) && hasPendingReviewCandidates(task)) return '失败 · 待审核'
  if (hasPendingReviewCandidates(task)) return '待审核'
  return extractionTaskStatusLabel(task.status, runningLabel)
}

export function extractionModeLabel(mode: string) {
  if (mode === 'rule') return extractionModeLabels.local
  return extractionModeLabels[mode as ExtractionMode] ?? mode
}
