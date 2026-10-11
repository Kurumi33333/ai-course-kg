import { apiRequest } from './request'
import { toAuthResponse, toUser, type ApiSchemas } from './adapters'

export const authApi = {
  register: async (payload: ApiSchemas['UserCreate']) => {
    const response = await apiRequest({ path: '/api/auth/register', method: 'post', data: payload })
    return toUser(response.data)
  },
  login: async (payload: ApiSchemas['LoginRequest']) => {
    const response = await apiRequest({ path: '/api/auth/login', method: 'post', data: payload })
    return toAuthResponse(response.data)
  },
  me: async () => {
    const response = await apiRequest({ path: '/api/auth/me', method: 'get' })
    return toUser(response.data)
  },
}
