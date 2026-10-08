import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ProfilePage from '../ProfilePage.vue'
import { useAuthStore } from '../../stores/auth.store'

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders user details and performs logout', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    auth.user = {
      id: 1,
      username: 'teacher_zhang',
      email: 'zhang@example.com',
      role: 'admin',
      is_active: true,
      created_at: '2026-01-15T08:00:00Z',
    }

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/profile', component: ProfilePage },
        { path: '/login', component: { template: '<div>Login</div>' } },
      ],
    })
    await router.push('/profile')
    await router.isReady()

    const wrapper = mount(ProfilePage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          AppLayout: { template: '<div><slot /></div>' },
          PageContainer: { template: '<div><slot /></div>' },
          MotionPage: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('账号设置')
    expect(wrapper.text()).toContain('teacher_zhang')
    expect(wrapper.text()).toContain('zhang@example.com')
    expect(wrapper.text()).toContain('管理员')
    expect(wrapper.text()).toContain('管理系统用户')

    const logoutButton = wrapper.findAll('button').find((btn) => btn.text().includes('退出登录'))
    expect(logoutButton).toBeTruthy()
    await logoutButton?.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/login')
  })
})
