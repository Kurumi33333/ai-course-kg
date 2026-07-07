import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '../api/auth'
import type { User } from '../types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('kg_token') || '')
  const user = ref<User | null>(null)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isAuthenticated = computed(() => Boolean(token.value))

  async function login(username: string, password: string) {
    const res = await authApi.login({ username, password })
    token.value = res.access_token
    user.value = res.user
    localStorage.setItem('kg_token', res.access_token)
  }

  async function register(username: string, email: string, password: string) {
    await authApi.register({ username, email, password })
    await login(username, password)
  }

  async function loadMe() {
    if (!token.value) return
    user.value = await authApi.me()
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('kg_token')
  }

  return { token, user, isAdmin, isAuthenticated, login, register, loadMe, logout }
})
