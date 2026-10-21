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

/** Real batch progress reported by the backend while the model works; null when not tracked. */
export function extractionTaskProgress(task: Pick<ExtractionTask, 'status' | 'progress_done' | 'progress_total' | 'progress_partial'>) {
  if (!isExtractionTaskRunning(task.status)) return null
  const total = task.progress_total ?? 0
  if (total <= 0) return null
  const done = Math.min(Math.max(task.progress_done ?? 0, 0), total)
  const partial = done < total ? Math.min(Math.max(task.progress_partial ?? 0, 0), 1) : 0
  return { done, total, percent: Math.round(((done + partial) / total) * 100) }
}

export const extractionStages = ['阅读资料', '规则预扫', '模型分析', '校验入库'] as const

type StageFields = Pick<
  ExtractionTask,
  'status' | 'progress_done' | 'progress_total' | 'progress_partial' | 'progress_note'
>

/** Which ritual step a task is in, derived from the backend's real progress fields. */
export function extractionTaskStage(task: StageFields) {
  if (isExtractionTaskCompleted(task.status)) return extractionStages.length
  if (!isExtractionTaskRunning(task.status)) return 0
  const total = task.progress_total ?? 0
  if (total <= 0) return 0
  const note = task.progress_note ?? ''
  if (note.includes('校验') || (task.progress_done ?? 0) >= total) return 3
  if ((task.progress_partial ?? 0) > 0 || note.startsWith('已识别') || note.startsWith('思考')) return 2
  return 1
}

/** Knowledge points the model has visibly produced so far, parsed from the live note. */
export function extractionLiveFindings(task: Pick<ExtractionTask, 'progress_note'>) {
  const match = /^已识别 (\d+) 个知识点：(.+)$/.exec(task.progress_note ?? '')
  if (!match) return { count: 0, names: [] as string[] }
  return { count: Number(match[1]), names: (match[2] ?? '').split('、').filter(Boolean) }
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
