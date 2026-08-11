import type { Course, DashboardNextAction, ExtractionTask } from '../types'

export type DashboardActivityTab = 'nodes' | 'tasks'

export type DashboardNodeEmptyState = {
  title: string
  description: string
  action: string
}

export function resolveDashboardActivityTab(taskCount: number, nodeCount: number): DashboardActivityTab {
  if (taskCount > 0) return 'tasks'
  if (nodeCount > 0) return 'nodes'
  return 'nodes'
}

export function resolveDashboardNodeEmptyState(courseNodeCount: number): DashboardNodeEmptyState {
  if (courseNodeCount > 0) {
    return {
      title: '知识点已存在，暂无最近建设记录',
      description: '打开知识图谱查看当前课程已确认的全部知识点。',
      action: '查看知识图谱',
    }
  }

  return {
    title: '还没有正式知识点',
    description: '完成候选审核后的知识点会显示在这里。',
    action: '去准备资源',
  }
}

export function resolveDashboardNextAction(options: {
  course: Course
  tasks: ExtractionTask[]
  pendingCandidateCount: number
  isAdmin: boolean
}): DashboardNextAction {
  const { course, tasks, pendingCandidateCount, isAdmin } = options
  const activeTask = tasks.find((task) => task.status === 'pending' || task.status === 'running')
  const latestTask = tasks[0]

  if (pendingCandidateCount > 0) {
    if (isAdmin) {
      return {
        kind: 'link',
        label: '去审核',
        description: `${pendingCandidateCount} 个候选知识点或关系等待确认。`,
        href: `/courses/${course.id}/review`,
        tone: 'warning',
      }
    }

    return {
      kind: 'link',
      label: '查看抽取任务',
      description: '抽取结果正在等待课程建设流程继续推进。',
      href: `/courses/${course.id}/extraction`,
      tone: 'info',
    }
  }

  if (activeTask) {
    return {
      kind: 'link',
      label: '查看抽取任务',
      description: activeTask.status === 'running' ? '课程资料正在生成候选知识点。' : '抽取任务已排队，等待处理。',
      href: `/courses/${course.id}/extraction`,
      tone: 'info',
    }
  }

  if (course.resource_count === 0) {
    return {
      kind: 'link',
      label: '上传第一份资源',
      description: '从课程资料开始建设可靠、可追溯的知识图谱。',
      href: `/courses/${course.id}/resources`,
      tone: 'primary',
    }
  }

  if (!latestTask || latestTask.status === 'failed') {
    return {
      kind: 'task',
      label: '开始抽取',
      description: '使用已上传的课程资源生成候选知识点和关系。',
      tone: 'primary',
    }
  }

  return {
    kind: 'link',
    label: '进入课程工作台',
    description: '查看当前课程的资源、图谱和建设进度。',
    href: `/courses/${course.id}`,
    tone: 'success',
  }
}
