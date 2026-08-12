import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import DashboardActivityTable from '../DashboardActivityTable.vue'

vi.stubGlobal('ResizeObserver', class {
  private readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }

  observe() {
    this.callback([], this as unknown as ResizeObserver)
  }

  unobserve() {}

  disconnect() {}
})

describe('DashboardActivityTable tabs', () => {
  it('keeps the shadcn tabs semantics while moving one motion indicator between triggers', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: { template: '<div />' } },
        { path: '/courses/:courseId/graph', component: { template: '<div />' } },
        { path: '/courses/:courseId/extraction', component: { template: '<div />' } },
        { path: '/courses/:courseId/resources', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(DashboardActivityTable, {
      props: {
        nodes: [],
        tasks: [],
        courseId: 1,
        courseNodeCount: 0,
        courseResourceCount: 0,
        canReview: false,
      },
      global: {
        plugins: [router],
      },
    })
    await flushPromises()
    await nextTick()

    const triggers = wrapper.findAll('[data-slot="tabs-trigger"]')
    expect(triggers).toHaveLength(2)
    expect(triggers[0].attributes('data-state')).toBe('active')
    expect(wrapper.findAll('.dashboard-activity-tab-indicator')).toHaveLength(1)

    await triggers[1].trigger('mousedown', { button: 0 })
    await flushPromises()

    expect(wrapper.findAll('.dashboard-activity-tab-indicator')).toHaveLength(1)
    expect(triggers[1].attributes('data-state')).toBe('active')
    expect(triggers[0].attributes('data-state')).toBe('inactive')

    wrapper.unmount()
  })

  it.each([
    { canReview: false, label: '查看抽取任务', target: '/courses/1/extraction' },
    { canReview: true, label: '进入 Review', target: '/courses/1/review/7' },
  ])('routes a pending candidate action correctly when canReview=$canReview', async ({ canReview, label, target }) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: { template: '<div />' } },
        { path: '/courses/:courseId/extraction', component: { template: '<div />' } },
        { path: '/courses/:courseId/review/:taskId', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(DashboardActivityTable, {
      props: {
        nodes: [],
        tasks: [{
          id: 7,
          course_id: 1,
          resource_id: 3,
          mode: 'hybrid',
          status: 'completed',
          candidate_node_count: 2,
          candidate_relation_count: 1,
          pending_candidate_node_count: 2,
          pending_candidate_relation_count: 1,
        }],
        courseId: 1,
        courseNodeCount: 0,
        courseResourceCount: 1,
        canReview,
      },
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.get(`[aria-label="查看抽取任务"]`).trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain(label)
    expect(router.currentRoute.value.fullPath).toBe(target)
    wrapper.unmount()
  })

  it('keeps a fresh course focused on the single command-center action', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: { template: '<div />' } },
        { path: '/courses/:courseId/graph', component: { template: '<div />' } },
        { path: '/courses/:courseId/extraction', component: { template: '<div />' } },
        { path: '/courses/:courseId/resources', component: { template: '<div />' } },
      ],
    })
    await router.push('/dashboard')
    await router.isReady()

    const wrapper = mount(DashboardActivityTable, {
      props: {
        nodes: [],
        tasks: [],
        courseId: 1,
        courseNodeCount: 0,
        courseResourceCount: 0,
        canReview: false,
      },
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('课程动态从第一份资料开始')
    expect(wrapper.text()).not.toContain('打开知识图谱')
    expect(wrapper.text()).not.toContain('去准备资源')
    wrapper.unmount()
  })
})
