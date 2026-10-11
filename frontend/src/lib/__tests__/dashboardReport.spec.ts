import { describe, expect, it } from 'vitest'
import { buildDashboardReportHtml } from '../dashboardReport'
import type { DashboardReportSnapshot } from '../../types'
import { courseFixture, extractionTaskFixture } from '../../__tests__/apiFixtures'

const snapshot: DashboardReportSnapshot = {
  course: courseFixture({
    id: 1,
    name: '人工智能基础',
    code: 'UIQA-AI',
    description: '课程描述',
    cover_url: null,
    resource_count: 4,
    node_count: 18,
    relation_count: 26,
    updated_at: '2026-08-10T08:00:00Z',
  }),
  totals: { nodes: 18, relations: 26, resources: 4 },
  nodes: [
    { id: 'node-1', node_id: 1, label: '<人工智能>', type: '概念', chapter: '第一章' },
  ],
  tasks: [
    extractionTaskFixture({
      id: 7,
      course_id: 1,
      resource_id: 3,
      mode: 'hybrid',
      status: 'completed',
      error_message: null,
      candidate_node_count: 5,
      candidate_relation_count: 4,
      pending_candidate_node_count: 2,
      pending_candidate_relation_count: 1,
    }),
  ],
}

describe('dashboardReport', () => {
  it('builds a readable HTML report from real snapshot data and escapes content', () => {
    const html = buildDashboardReportHtml(snapshot)

    expect(html).toContain('<title>人工智能基础 · 知识图谱报告</title>')
    expect(html).toContain('<strong>18</strong><span>知识点数量</span>')
    expect(html).not.toContain('课程数量')
    expect(html).toContain('&lt;人工智能&gt;')
    expect(html).toContain('待审核')
    expect(html).not.toContain('<人工智能>')
  })
})
