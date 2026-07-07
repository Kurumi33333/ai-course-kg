import { api } from './client'
import type { AuthResponse, User } from '../types'

export const authApi = {
  register: (payload: { username: string; email: string; password: string }) => api.post<User>('/auth/register', payload).then((r) => r.data),
  login: (payload: { username: string; password: string }) => api.post<AuthResponse>('/auth/login', payload).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
}
