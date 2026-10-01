import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ReviewAgentBubble from '../ReviewAgentBubble.vue'
import ReviewCandidateList from '../ReviewCandidateList.vue'
import type { ReviewCandidate } from '../../../domain/reviewModel'

const mockCandidate: ReviewCandidate = {
  id: 1,
  task_id: 1,
  course_id: 1,
  resource_id: 10,
  name: '卷积神经网络 (CNN)',
  type: '模型',
  confidence: 0.94,
  evidence_text: '卷积神经网络在计算机视觉领域展现了强大的特征提取能力。',
  status: 'pending',
}

const unsupportedCandidate: ReviewCandidate = {
  id: 2,
  task_id: 1,
  course_id: 1,
  resource_id: 10,
  name: '未知实体',
  type: '后端不支持的类型',
  confidence: 0.75,
  evidence_text: '未知依据',
  status: 'pending',
}

describe('ReviewAgentBubble', () => {
  it('renders candidate as an AI Agent chat bubble with avatar rail', () => {
    const wrapper = mount(ReviewAgentBubble, {
      props: {
        candidate: mockCandidate,
        status: 'pending',
        busy: null,
        resourceName: '深度学习导论.pdf',
        isSelected: true,
      },
    })

    // Check Agent avatar and title
    expect(wrapper.text()).toContain('AI 知识抽取助手')
    expect(wrapper.text()).toContain('知识点建议')
    expect(wrapper.text()).toContain('深度学习导论.pdf')

    // Check bubble content
    expect(wrapper.text()).toContain('卷积神经网络 (CNN)')
    expect(wrapper.text()).toContain('模型')
    expect(wrapper.text()).toContain('94%')
    expect(wrapper.text()).toContain('卷积神经网络在计算机视觉领域展现了强大的特征提取能力。')

    // Check speech bubble elements
    expect(wrapper.find('.review-agent-chat-bubble').exists()).toBe(true)
    expect(wrapper.find('.review-agent-avatar').exists()).toBe(true)
  })

  it('emits decide on clicking through approve button', async () => {
    const wrapper = mount(ReviewAgentBubble, {
      props: {
        candidate: mockCandidate,
        status: 'pending',
        busy: null,
        resourceName: '深度学习导论.pdf',
      },
    })

    const acceptButton = wrapper.findAll('button').find((btn) => btn.attributes('aria-label')?.startsWith('通过 '))
    expect(acceptButton).toBeTruthy()
    await acceptButton?.trigger('click')

    expect(wrapper.emitted('decide')).toBeTruthy()
    expect(wrapper.emitted('decide')?.[0]).toEqual([true, mockCandidate])
  })

  it('disables approve button and shows warning for unsupported candidate', () => {
    const wrapper = mount(ReviewAgentBubble, {
      props: {
        candidate: unsupportedCandidate,
        status: 'pending',
        busy: null,
        resourceName: '深度学习导论.pdf',
      },
    })

    expect(wrapper.text()).toContain('知识点类型不受支持')
    const approveButton = wrapper.findAll('button').find((btn) => btn.attributes('aria-label')?.startsWith('通过 '))
    expect(approveButton?.element.disabled).toBe(true)
  })
})

describe('ReviewCandidateList', () => {
  it('renders stacked chat bubbles for all candidates', () => {
    const resourceMap = new Map([[10, '深度学习导论.pdf']])
    const wrapper = mount(ReviewCandidateList, {
      props: {
        rows: [mockCandidate, unsupportedCandidate],
        status: 'pending',
        busy: null,
        resourceMap,
        selectedIndex: 0,
      },
    })

    expect(wrapper.findAll('.review-agent-chat-item').length).toBe(2)
    expect(wrapper.text()).toContain('卷积神经网络 (CNN)')
    expect(wrapper.text()).toContain('未知实体')
  })
})
