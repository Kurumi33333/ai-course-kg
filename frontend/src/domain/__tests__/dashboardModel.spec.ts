import { describe, expect, it } from 'vitest'
import {
  groupDashboardTasks,
  resolveDashboardNextAction,
} from '../dashboardModel'
import type { ExtractionTask } from '../../types'
import { courseFixture, extractionTaskFixture } from '../../__tests__/apiFixtures'

const course = courseFixture({
  id: 7,
  name: '操作系统',
  code: 'OS-101',
  description: '理解操作系统的核心机制。',
  cover_url: null,
  resource_count: 2,
  node_count: 8,
  relation_count: 11,
})

const task = (overrides: Partial<ExtractionTask> = {}) => extractionTaskFixture({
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

describe('groupDashboardTasks', () => {
  it('derives actionable and recent tasks from the same task classification', () => {
    const groups = groupDashboardTasks([
      task({ id: 1, status: 'running' }),
      task({ id: 2, status: 'failed' }),
      task({ id: 3, status: 'completed', pending_candidate_node_count: 1 }),
      task({ id: 4, status: 'completed' }),
    ])

    expect(groups.actionable.map(({ id }) => id)).toEqual([1, 2, 3])
    expect(groups.recent.map(({ id }) => id)).toEqual([4])
  })

  it('keeps review candidates out of the processing group', () => {
    const tasks = [
      task({ id: 1, status: 'running' }),
      task({ id: 2, status: 'running', pending_candidate_relation_count: 2 }),
      task({ id: 3, status: 'completed', pending_candidate_node_count: 1 }),
      task({ id: 4, status: 'failed' }),
    ]
    const groups = groupDashboardTasks(tasks)

    expect(groups.all).toBe(tasks)
    expect(groups.review.map(({ id }) => id)).toEqual([2, 3])
    expect(groups.processing.map(({ id }) => id)).toEqual([1])
  })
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
      destination: 'review',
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
      destination: 'extraction',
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
    expect(action).toMatchObject({ kind: 'link', destination: 'extraction' })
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
      destination: 'resources',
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
      destination: 'course',
      tone: 'success',
    })
  })
})
