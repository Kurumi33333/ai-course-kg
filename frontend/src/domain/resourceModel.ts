import type { Resource } from '../types'

export const resourceUploadExtensions = ['txt', 'docx', 'pdf'] as const
export const resourceUploadAccept = resourceUploadExtensions.map((extension) => `.${extension}`).join(',')

export function isExtractableResource(resource: Pick<Resource, 'file_type' | 'parse_status'>) {
  return resourceUploadExtensions.includes(resource.file_type as typeof resourceUploadExtensions[number])
    && ['parsed', 'completed'].includes(resource.parse_status)
}
