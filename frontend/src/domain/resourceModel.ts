import type { ExtractionTask, Resource } from '../types'
import { extractionTaskStatusValues } from '../types/extraction'
import { resourceParseStatusValues } from '../types/resource'
import {
  isExtractionTaskCompleted,
  isExtractionTaskFailed,
  extractionTaskProgress,
  extractionTaskStatusLabel,
  isExtractionTaskInProgress,
} from './extractionTaskModel'

export const resourceUploadExtensions = ['txt', 'docx', 'pdf'] as const
export const resourceUploadAccept = resourceUploadExtensions.map((extension) => `.${extension}`).join(',')

export function createResourceNameIndex(resources: readonly Resource[]) {
  return new Map(resources.map((resource) => [resource.id, resource.original_filename] as const))
}

export function extractionTaskResourceName(
  task: Pick<ExtractionTask, 'resource_id'>,
  resourceNames: ReadonlyMap<number, string>,
) {
  return resourceNames.get(task.resource_id) || `课程资料 #${task.resource_id}`
}

export function formatResourceSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function isParsedResource(resource: Pick<Resource, 'parse_status'>) {
  return resource.parse_status === resourceParseStatusValues.parsed
    || resource.parse_status === resourceParseStatusValues.completed
}

export function supportsResourceExtraction(resource: Pick<Resource, 'file_type'>) {
  return resourceUploadExtensions.some((extension) => extension === resource.file_type)
}

export function isExtractableResource(resource: Pick<Resource, 'file_type' | 'parse_status'>) {
  return supportsResourceExtraction(resource) && isParsedResource(resource)
}

export function resourceActionLabel(fileType: string) {
  if (fileType === 'link') return '访问'
  if (fileType === 'mp4') return '播放'
  return '预览'
}

export function resourceFileTypeLabel(fileType: string) {
  return fileType === 'link' ? '网页' : fileType.toUpperCase()
}

export function isResourceExtractionActive(task?: ExtractionTask) {
  return isExtractionTaskInProgress(task?.status)
}

export type ResourceStatusTone = 'success' | 'active' | 'error' | 'neutral'

export function resourceProcessingStatus(
  resource: Resource,
  task?: ExtractionTask,
): { label: string; tone: ResourceStatusTone } {
  if (task && isExtractionTaskInProgress(task.status)) {
    const progress = extractionTaskProgress(task)
    const label = extractionTaskStatusLabel(task.status)
    return { label: progress ? `${label} ${progress.percent}%` : label, tone: 'active' }
  }
  if (isExtractionTaskFailed(task?.status)) return { label: '抽取失败', tone: 'error' }
  if (!supportsResourceExtraction(resource)) return { label: '参考资料', tone: 'neutral' }
  if (isParsedResource(resource)) return { label: '已解析', tone: 'success' }
  if (resource.parse_status === resourceParseStatusValues.failed) return { label: '解析失败', tone: 'error' }
  if (resource.parse_status === resourceParseStatusValues.pending) return { label: '解析中', tone: 'active' }
  return { label: '待解析', tone: 'neutral' }
}

export function resourceCandidateCount(resource: Resource, task?: ExtractionTask) {
  if (!task || !supportsResourceExtraction(resource)) return '—'
  return task.candidate_node_count > 0 ? String(task.candidate_node_count) : '—'
}

export function resourcePreviewText(resource: Resource, task?: ExtractionTask) {
  if (resource.preview_text?.trim()) {
    const preview = resource.preview_text.trim()
    if (isResourceExtractionActive(task)) return preview
    const concise = preview.replace(/^(?:本讲义介绍|本章讨论|本文介绍|本节介绍)/u, '')
    const characters = Array.from(concise)
    return characters.length > 17 ? `${characters.slice(0, 16).join('')}…` : concise
  }
  if (!supportsResourceExtraction(resource)) return '课件用于补充参考，可直接预览。'
  if (task?.status === extractionTaskStatusValues.running) return '正在识别知识点与关系，完成后可进入审核。'
  if (task?.status === extractionTaskStatusValues.pending) return '抽取任务正在排队，完成后会显示候选知识点。'
  if (isExtractionTaskFailed(task?.status)) return '上次抽取未完成，可点击「开始抽取」重新发起。'
  if (isParsedResource(resource)) return '内容已完成解析，可继续进行知识抽取。'
  return '文件上传后将解析正文，并生成可审核的知识点。'
}

export function resourceExtractionActionLabel(task?: ExtractionTask) {
  if (task && isExtractionTaskInProgress(task.status)) return extractionTaskStatusLabel(task.status)
  if (task && isExtractionTaskCompleted(task.status)) return '重新抽取'
  return '开始抽取'
}
