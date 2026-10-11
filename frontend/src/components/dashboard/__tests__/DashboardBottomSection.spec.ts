import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import DashboardBottomSection from '../DashboardBottomSection.vue'
import {
  courseFixture,
  extractionTaskFixture,
  knowledgeNodeFixture,
  resourceFixture,
} from '../../../__tests__/apiFixtures'

async function mountSection(props: InstanceType<typeof DashboardBottomSection>['$props']) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/dashboard', component: { template: '<div />' } },
      { path: '/courses/:courseId/resources', component: { template: '<div />' } },
      { path: '/courses/:courseId/extraction', component: { template: '<div />' } },
      { path: '/nodes/:nodeId', component: { template: '<div />' } },
    ],
  })
  await router.push('/dashboard')
  await router.isReady()

  return mount(DashboardBottomSection, {
    props,
    global: {
      plugins: [router],
      stubs: {
        AppMaterialCard: { template: '<div><slot /></div>' },
        ErrorState: {
          props: ['title'],
          emits: ['retry'],
          template: "<button data-testid='activity-retry' @click='$emit(\"retry\")'>{{ title }}</button>",
        },
      },
    },
  })
}

describe('DashboardBottomSection', () => {
  it('sorts recent resources, nodes, and extraction tasks by activity time and links to each destination', async () => {
    const wrapper = await mountSection({
      course: courseFixture({ id: 3, resource_count: 1, node_count: 1 }),
      resources: [
        resourceFixture({
          id: 5,
          course_id: 3,
          original_filename: '课程讲义.pdf',
          created_at: '2026-01-02T00:00:00Z',
        }),
      ],
      nodes: [
        knowledgeNodeFixture({
          id: 9,
          course_id: 3,
          name: '知识点更新',
          updated_at: '2026-01-04T00:00:00Z',
        }),
      ],
      tasks: [
        extractionTaskFixture({
          id: 7,
          course_id: 3,
          resource_id: 5,
          status: 'running',
          created_at: '2026-01-03T00:00:00Z',
          updated_at: '2026-01-03T00:00:00Z',
        }),
      ],
    })

    const rows = wrapper.findAll('.dashboard-library-activity-row')
    expect(rows.map((row) => row.text())).toEqual([
      expect.stringContaining('知识点更新'),
      expect.stringContaining('抽取任务 #7'),
      expect.stringContaining('课程讲义.pdf'),
    ])
    expect(rows.map((row) => row.attributes('href'))).toEqual([
      '/nodes/9',
      '/courses/3/extraction',
      '/courses/3/resources',
    ])

    wrapper.unmount()
  })

  it('offers a retry action when recent activity failed to load', async () => {
    const wrapper = await mountSection({
      course: courseFixture({ resource_count: 1 }),
      loadError: true,
    })

    await wrapper.get('[data-testid="activity-retry"]').trigger('click')

    expect(wrapper.emitted('retry')).toHaveLength(1)
    wrapper.unmount()
  })

  it('shows an empty message when a course has content but no recent activity', async () => {
    const wrapper = await mountSection({
      course: courseFixture({ node_count: 2 }),
    })

    expect(wrapper.get('[role="status"]').text()).toContain('暂无近期工作记录')
    wrapper.unmount()
  })
})
