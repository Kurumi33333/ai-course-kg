import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import UsersPage from '../UsersPage.vue'
import { userApi } from '../../api'
import { useAuthStore } from '../../stores/auth.store'

import type { User } from '../../types'

vi.mock('../../api', () => ({
  userApi: {
    list: vi.fn(),
    role: vi.fn(),
    status: vi.fn(),
  },
}))

const mockUsers: User[] = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@example.com',
    role: 'admin',
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    username: 'student1',
    email: 'student1@example.com',
    role: 'user',
    is_active: true,
    created_at: '2026-01-02T00:00:00Z',
  },
]

describe('UsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(userApi.list).mockResolvedValue({
      items: mockUsers,
      total: 2,
      page: 1,
      page_size: 20,
    })
    vi.mocked(userApi.role).mockResolvedValue({
      ...mockUsers[1],
      role: 'admin',
    })
    vi.mocked(userApi.status).mockResolvedValue({
      ...mockUsers[1],
      is_active: false,
    })
  })

  it('renders users list and handles role / status changes', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    auth.user = {
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      role: 'admin',
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/users', component: UsersPage }],
    })
    await router.push('/users')
    await router.isReady()

    const wrapper = mount(UsersPage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
          Sheet: { props: ['open'], template: '<div v-if="open" data-testid="user-confirm-sheet"><slot /></div>' },
          SheetContent: { template: '<div><slot /></div>' },
          SheetHeader: { template: '<header><slot /></header>' },
          SheetTitle: { template: '<h2><slot /></h2>' },
          SheetDescription: { template: '<p><slot /></p>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('用户管理')
    expect(wrapper.text()).toContain('admin')
    expect(wrapper.text()).toContain('student1')

    // Find role change buttons
    const roleButtons = wrapper.findAll('.users-role-action button')
    expect(roleButtons.length).toBeGreaterThan(0)
    // First button (current user) should be disabled
    expect((roleButtons[0].element as HTMLButtonElement).disabled).toBe(true)

    // Trigger role change for student1 (second user)
    await roleButtons[1].trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="user-confirm-sheet"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('确认角色变更')

    // Confirm role change
    const confirmBtn = wrapper.findAll('button').find((btn) => btn.text().includes('确认变更'))
    expect(confirmBtn).toBeTruthy()
    await confirmBtn?.trigger('click')
    await flushPromises()

    expect(userApi.role).toHaveBeenCalledWith(2, 'admin')
  })
})
