import axios from 'axios'
import { STORAGE_KEYS } from '../lib/storageKeys'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
})

// The public demo has no backend: every request is answered in the browser from seeded course data.
if (import.meta.env.VITE_PUBLIC_DEMO === 'true') {
  api.defaults.adapter = async (config) => (await import('../demo/mockAdapter')).demoAdapter(config)
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.authToken)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
