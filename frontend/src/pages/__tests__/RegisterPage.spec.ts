import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createPinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RegisterPage from '../RegisterPage.vue'
import { useAuthStore } from '../../stores/auth.store'

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('registers new user and navigates to dashboard', async () => {
    const pinia = createPinia()
    const auth = useAuthStore(pinia)
    vi.spyOn(auth, 'register').mockResolvedValue()

    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/register', component: RegisterPage },
        { path: '/dashboard', component: { template: '<div>Dashboard</div>' } },
      ],
    })
    await router.push('/register')
    await router.isReady()

    const wrapper = mount(RegisterPage, {
      global: {
        plugins: [pinia, router],
        stubs: {
          MotionPage: { template: '<div><slot /></div>' },
          AuthShell: { template: '<div class="auth-shell"><slot /><slot name="footer" /></div>' },
        },
      },
    })
    await flushPromises()

    await wrapper.get('#register-username').setValue('newuser')
    await wrapper.get('#register-email').setValue('newuser@example.com')
    await wrapper.get('#register-password').setValue('password123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(auth.register).toHaveBeenCalledWith('newuser', 'newuser@example.com', 'password123')
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })
})
