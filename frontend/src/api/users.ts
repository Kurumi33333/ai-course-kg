import { apiRequest, requestConfig } from './request'
import type { User } from '../types'
import { mapApiPage, toUser } from './adapters'

export const userApi = {
  list: async (page: number, pageSize: number) => {
    const response = await apiRequest({ path: '/api/users', method: 'get', ...requestConfig({ page, pageSize }) })
    return mapApiPage(response.data, toUser)
  },
  role: async (id: number, role: User['role']) => {
    const response = await apiRequest({
      path: '/api/users/{user_id}/role',
      method: 'patch',
      pathParams: { user_id: id },
      data: { role },
    })
    return toUser(response.data)
  },
  status: async (id: number, isActive: boolean) => {
    const response = await apiRequest({
      path: '/api/users/{user_id}/status',
      method: 'patch',
      pathParams: { user_id: id },
      data: { is_active: isActive },
    })
    return toUser(response.data)
  },
}
