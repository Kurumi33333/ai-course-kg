import type { Resource } from '../types'

export const resourceUploadExtensions = ['txt', 'docx', 'pdf'] as const
export const resourceUploadAccept = resourceUploadExtensions.map((extension) => `.${extension}`).join(',')

export function formatResourceSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function isParsedResource(resource: Pick<Resource, 'parse_status'>) {
  return resource.parse_status === 'parsed' || resource.parse_status === 'completed'
}

export function supportsResourceExtraction(resource: Pick<Resource, 'file_type'>) {
  return resourceUploadExtensions.includes(resource.file_type as typeof resourceUploadExtensions[number])
}

export function isExtractableResource(resource: Pick<Resource, 'file_type' | 'parse_status'>) {
  return supportsResourceExtraction(resource) && isParsedResource(resource)
}

export function resourceActionLabel(fileType: string) {
  if (fileType === 'link') return '访问'
  if (fileType === 'mp4') return '播放'
  return '预览'
}
