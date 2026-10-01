import { describe, expect, it } from 'vitest'
import {
  resolveDashboardActivityTab,
  resolveDashboardNextAction,
  resolveDashboardNodeEmptyState,
} from '../dashboardState'
import type { Course, ExtractionTask } from '../../types'

const course: Course = {
  id: 7,
  name: '操作系统',
  code: 'OS-101',
  description: '理解操作系统的核心机制。',
  cover_url: null,
  resource_count: 2,
  node_count: 8,
  relation_count: 11,
}

const task = (overrides: Partial<ExtractionTask> = {}): ExtractionTask => ({
  id: 1,
  course_id: course.id,
  resource_id: 3,
  mode: 'hybrid',
  status: 'completed',
  error_message: null,
  candidate_node_count: 5,
  candidate_relation_count: 4,
  pending_candidate_node_count: 0,
  pending_candidate_relation_count: 0,
  ...overrides,
})

describe('resolveDashboardNextAction', () => {
  it('prioritizes review candidates over an active extraction task', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [task({ status: 'running' })],
      pendingCandidateCount: 3,
      isAdmin: true,
    })

    expect(action).toMatchObject({
      kind: 'link',
      label: '去审核',
      href: '/courses/7/review',
      tone: 'warning',
    })
  })

  it('routes ordinary users to extraction tasks when candidates are pending', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [task({ status: 'running' })],
      pendingCandidateCount: 2,
      isAdmin: false,
    })

    expect(action).toMatchObject({
      label: '查看识别进度',
      href: '/courses/7/extraction',
      tone: 'info',
    })
  })

  it('shows the active extraction task when no candidates are pending', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [task({ status: 'pending' })],
      pendingCandidateCount: 0,
      isAdmin: true,
    })

    expect(action.label).toBe('查看识别进度')
    expect(action.href).toBe('/courses/7/extraction')
  })

  it('asks for the first resource before offering extraction', () => {
    const action = resolveDashboardNextAction({
      course: { ...course, resource_count: 0 },
      tasks: [],
      pendingCandidateCount: 0,
      isAdmin: true,
    })

    expect(action).toMatchObject({
      label: '上传第一份资源',
      href: '/courses/7/resources',
      tone: 'primary',
    })
  })

  it('opens the task dialog when resources exist without an extraction task', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [],
      pendingCandidateCount: 0,
      isAdmin: true,
    })

    expect(action).toMatchObject({
      kind: 'task',
      label: '开始识别',
      tone: 'primary',
    })
  })

  it('offers extraction again after the latest task fails', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [task({ status: 'failed' })],
      pendingCandidateCount: 0,
      isAdmin: true,
    })

    expect(action.kind).toBe('task')
    expect(action.label).toBe('开始识别')
  })

  it('enters the course workspace after a completed task', () => {
    const action = resolveDashboardNextAction({
      course,
      tasks: [task()],
      pendingCandidateCount: 0,
      isAdmin: true,
    })

    expect(action).toMatchObject({
      kind: 'link',
      label: '进入课程工作台',
      href: '/courses/7',
      tone: 'success',
    })
  })
})

describe('dashboard activity state', () => {
  it('opens pending tasks before the knowledge point overview', () => {
    expect(resolveDashboardActivityTab(2, 8)).toBe('tasks')
    expect(resolveDashboardActivityTab(0, 8)).toBe('nodes')
    expect(resolveDashboardActivityTab(0, 0)).toBe('nodes')
  })

  it('distinguishes an empty knowledge point list from a course with existing knowledge points', () => {
    expect(resolveDashboardNodeEmptyState(0)).toMatchObject({
      title: '还没有正式知识点',
      action: '去准备资源',
    })
    expect(resolveDashboardNodeEmptyState(6)).toMatchObject({
      title: '知识点已存在，暂无最近建设记录',
      action: '查看知识图谱',
    })
  })
})
