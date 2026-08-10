import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ComponentStatesPage from '../ComponentStatesPage.vue'

describe('ComponentStatesPage', () => {
  it('renders the shared state matrix and opens the Sheet example', async () => {
    const wrapper = mount(ComponentStatesPage, {
      global: {
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          Sheet: {
            props: ['open', 'title'],
            template: '<div v-if="open" data-testid="component-sheet"><slot /></div>',
          },
          SheetContent: { template: '<div><slot /></div>' },
          SheetHeader: { template: '<header><slot /></header>' },
          SheetTitle: { template: '<h2><slot /></h2>' },
          SheetDescription: { template: '<p><slot /></p>' },
        },
      },
    })

    expect(wrapper.text()).toContain('组件与交互状态')
    expect(wrapper.text()).toContain('按钮 Buttons')
    expect(wrapper.find('input[aria-invalid="true"]').exists()).toBe(true)

    const openButton = wrapper.findAll('button').find((button) => button.text().includes('打开 Sheet'))
    expect(openButton).toBeTruthy()
    await openButton?.trigger('click')
    expect(wrapper.find('[data-testid="component-sheet"]').exists()).toBe(true)
  })
})
