import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DashboardTaskDialog from '../DashboardTaskDialog.vue'
import { extractionApi, resourceApi } from '../../../api'
import { extractionTaskFixture, resourceFixture } from '../../../__tests__/apiFixtures'

vi.mock('../../../api', () => ({
  resourceApi: {
    list: vi.fn(),
  },
  extractionApi: {
    list: vi.fn(),
    start: vi.fn(),
  },
}))

const parsedResource = resourceFixture({
  id: 3,
  course_id: 1,
  original_filename: '人工智能基础课程讲义.pdf',
  file_type: 'pdf',
  file_size: 1024,
  parse_status: 'parsed',
  created_at: '2026-08-10T08:00:00Z',
  updated_at: '2026-08-10T08:00:00Z',
})

describe('DashboardTaskDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(resourceApi.list).mockResolvedValue({
      items: [
        parsedResource,
        { ...parsedResource, id: 4, original_filename: '处理中.txt', file_type: 'txt', parse_status: 'pending' },
        { ...parsedResource, id: 5, original_filename: '网页链接.url', file_type: 'link', parse_status: 'parsed' },
      ],
      total: 3,
      page: 1,
      page_size: 100,
    })
    vi.mocked(extractionApi.list).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 100,
    })
    vi.mocked(extractionApi.start).mockResolvedValue(extractionTaskFixture({
      id: 9,
      course_id: 1,
      resource_id: 3,
      mode: 'hybrid',
      status: 'pending',
      error_message: null,
      candidate_node_count: 0,
      candidate_relation_count: 0,
    }))
  })

  it('only lists extractable resources and starts the selected resource', async () => {
    const wrapper = mount(DashboardTaskDialog, {
      props: { courseId: 1, open: false },
    })

    await wrapper.setProps({ open: true })
    await flushPromises()

    expect(resourceApi.list).toHaveBeenCalledWith(1, expect.objectContaining({
      pageSize: 100,
      signal: expect.any(AbortSignal),
    }))
    expect(extractionApi.list).toHaveBeenCalledWith(1, expect.objectContaining({
      pageSize: 100,
      signal: expect.any(AbortSignal),
    }))

    const vm = wrapper.vm as unknown as {
      availableResources: Array<{ id: number; original_filename: string }>
      selectedResourceId: string
    }
    expect(vm.availableResources).toHaveLength(1)
    expect(vm.availableResources[0]!.original_filename).toBe('人工智能基础课程讲义.pdf')
    vm.selectedResourceId = '3'
    await flushPromises()

    const form = document.body.querySelector('form') as HTMLFormElement
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()

    expect(extractionApi.start).toHaveBeenCalledWith(3)
    expect(wrapper.emitted('started')?.[0]).toEqual([expect.objectContaining({ resource_id: 3 })])
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })
})
