import axios from 'axios'
import { apiRequest, requestConfig, type PageRequestOptions } from './request'
import type { Resource } from '../types'
import { mapApiPage, toResource } from './adapters'

export type ResourceOpenResult =
  | { kind: 'external'; url: string }
  | { kind: 'file'; blob: Blob }

type ExternalResourceOpenResult = Extract<ResourceOpenResult, { kind: 'external' }>

function isExternalResourceOpenResult(value: unknown): value is ExternalResourceOpenResult {
  return typeof value === 'object'
    && value !== null
    && 'kind' in value
    && value.kind === 'external'
    && 'url' in value
    && typeof value.url === 'string'
}

async function throwResourceOpenError(error: unknown): Promise<never> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    const payload = await error.response.data.text().then((value) => {
      try {
        return JSON.parse(value) as { detail?: string | { detail?: string } }
      } catch {
        return undefined
      }
    })
    const detail = payload?.detail
    const message = typeof detail === 'string' ? detail : detail?.detail
    if (message === 'Resource file is unavailable') throw new Error('该资源文件当前不可用，请重新上传后再试。')
    if (message === 'Resource link is invalid') throw new Error('该网页链接无效，请检查资源地址。')
    if (message) throw new Error(message)
  }
  throw error
}

export const resourceApi = {
  list: async (courseId: number, options: PageRequestOptions = {}) => {
    const response = await apiRequest({
      path: '/api/courses/{course_id}/resources',
      method: 'get',
      pathParams: { course_id: courseId },
      ...requestConfig(options),
    })
    return mapApiPage(response.data, toResource)
  },
  segments: async (resourceId: number) => {
    const response = await apiRequest({
      path: '/api/resources/{resource_id}/segments',
      method: 'get',
      pathParams: { resource_id: resourceId },
    })
    return response.data
  },
  upload: async (courseId: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    const response = await apiRequest({
      path: '/api/courses/{course_id}/resources',
      method: 'post',
      pathParams: { course_id: courseId },
      data: form,
    })
    return toResource(response.data)
  },
  open: async (resource: Resource): Promise<ResourceOpenResult> => {
    if (resource.file_type === 'link') {
      const response = await apiRequest({
        path: '/api/resources/{resource_id}/open',
        method: 'get',
        pathParams: { resource_id: resource.id },
      })
      if (!isExternalResourceOpenResult(response.data)) {
        throw new Error('服务器返回的网页资源格式无效。')
      }
      return response.data
    }
    try {
      const response = await apiRequest({
        path: '/api/resources/{resource_id}/open',
        method: 'get',
        pathParams: { resource_id: resource.id },
        responseType: 'blob',
      })
      return { kind: 'file', blob: response.data }
    } catch (error) {
      return throwResourceOpenError(error)
    }
  },
}
