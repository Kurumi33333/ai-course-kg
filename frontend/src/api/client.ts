import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('kg_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function errorText(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail?.detail) return detail.detail
    return error.message
  }
  return error instanceof Error ? error.message : '请求失败'
}
