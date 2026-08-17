import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from '../LoginPage.vue'
import { useAuthStore } from '../../stores/auth.store'

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('submits credentials and navigates to dashboard', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    vi.spyOn(auth, 'login').mockResolvedValue()

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', component: LoginPage },
        { path: '/dashboard', component: { template: '<div>Dashboard</div>' } },
      ],
    })
    await router.push('/login')
    await router.isReady()

    const wrapper = mount(LoginPage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          MotionPage: { template: '<div><slot /></div>' },
          AuthShell: { template: '<div class="auth-shell"><slot /><slot name="footer" /></div>' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('#login-username').setValue('testuser')
    await wrapper.get('#login-password').setValue('password123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(auth.login).toHaveBeenCalledWith('testuser', 'password123')
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })
})
