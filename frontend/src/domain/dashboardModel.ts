import type {
  Course,
  DashboardNextAction,
  ExtractionTask,
} from '../types'
import {
  hasPendingReviewCandidates,
  isExtractionTaskFailed,
  isExtractionTaskInProgress,
  isExtractionTaskRunning,
} from './extractionTaskModel'

export type DashboardTaskFilter = 'all' | 'review' | 'processing'

export function groupDashboardTasks(tasks: readonly ExtractionTask[]) {
  const actionable: ExtractionTask[] = []
  const recent: ExtractionTask[] = []
  const review: ExtractionTask[] = []
  const processing: ExtractionTask[] = []

  for (const task of tasks) {
    const hasPendingReview = hasPendingReviewCandidates(task)
    const inProgress = isExtractionTaskInProgress(task.status)

    if (inProgress || isExtractionTaskFailed(task.status) || hasPendingReview) {
      actionable.push(task)
    } else {
      recent.push(task)
    }

    if (hasPendingReview) {
      review.push(task)
    } else if (inProgress) {
      processing.push(task)
    }
  }

  return { all: tasks, actionable, recent, review, processing }
}

export function resolveDashboardNextAction(options: {
  course: Course
  tasks: ExtractionTask[]
  pendingCandidateCount: number
  isAdmin: boolean
}): DashboardNextAction {
  const { course, tasks, pendingCandidateCount, isAdmin } = options
  const activeTask = tasks.find((task) => isExtractionTaskInProgress(task.status))
  const latestTask = tasks[0]

  if (pendingCandidateCount > 0) {
    if (isAdmin) {
      return {
        kind: 'link',
        label: '去审核',
        description: '待确认的知识点和关系需要人工审核，通过后才会进入正式图谱。',
        destination: 'review',
        tone: 'warning',
      }
    }

    return {
      kind: 'link',
      label: '查看识别进度',
      description: '课程知识正在等待管理员确认后进入正式图谱。',
      destination: 'extraction',
      tone: 'info',
    }
  }

  if (activeTask) {
    return {
      kind: 'link',
      label: '查看识别进度',
      description: isExtractionTaskRunning(activeTask.status) ? '正在从课程资料中识别知识点和关系。' : '识别任务已排队，处理后会显示结果。',
      destination: 'extraction',
      tone: 'info',
    }
  }

  if (course.resource_count === 0) {
    return {
      kind: 'link',
      label: '上传第一份资源',
      description: '从课程资料开始建设可靠、可追溯的知识图谱。',
      destination: 'resources',
      tone: 'primary',
    }
  }

  if (!latestTask || isExtractionTaskFailed(latestTask.status)) {
    return {
      kind: 'task',
      label: '开始识别',
      description: '使用已上传的课程资料识别知识点和关系。',
      tone: 'primary',
    }
  }

  return {
    kind: 'link',
    label: '进入课程工作台',
    description: '查看当前课程的资源、图谱和建设进度。',
    destination: 'course',
    tone: 'success',
  }
}
