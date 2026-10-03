<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconAlertCircle,
  IconArrowUpRight,
  IconArrowsSort,
  IconBrandYoutube,
  IconDotsVertical,
  IconFileDescription,
  IconFileSpreadsheet,
  IconFileTypeDoc,
  IconFileTypePdf,
  IconFileTypePpt,
  IconFileTypeTxt,
  IconFileText,
  IconLink,
  IconLoader2,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-vue'
import type { ExtractionTask, Resource } from '../../types'
import { formatResourceSize, isExtractableResource, isParsedResource, resourceActionLabel, supportsResourceExtraction } from '../../domain/resourceModel'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

const props = withDefaults(defineProps<{
  resources: Resource[]
  tasks?: ExtractionTask[]
  extractingId?: number | null
  openingId?: number | null
  compact?: boolean
}>(), {
  tasks: () => [],
  extractingId: null,
  openingId: null,
  compact: false,
})

defineEmits<{
  extract: [resource: Resource]
  open: [resource: Resource]
}>()

const searchQuery = ref('')
const selectedType = ref('all')
const sortOrder = ref('newest')

const filters = [
  { value: 'all', label: '全部' },
  { value: 'pdf', label: 'PDF' },
  { value: 'docx', label: 'DOCX' },
  { value: 'pptx', label: 'PPTX' },
  { value: 'txt', label: 'TXT' },
  { value: 'link', label: '网页' },
]

const taskByResource = computed(() => {
  const byResource = new Map<number, ExtractionTask>()
  for (const task of props.tasks) {
    if (!byResource.has(task.resource_id)) byResource.set(task.resource_id, task)
  }
  return byResource
})

const visibleResources = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()
  return props.resources
    .filter((resource) => selectedType.value === 'all' || resource.file_type.toLowerCase() === selectedType.value)
    .filter((resource) => !query || `${resource.original_filename} ${resource.file_type}`.toLocaleLowerCase().includes(query))
    .slice()
    .sort((left, right) => {
      if (sortOrder.value === 'name') return left.original_filename.localeCompare(right.original_filename, 'zh-CN')
      if (sortOrder.value === 'size') return right.file_size - left.file_size
      const leftActive = hasActiveTask(left)
      const rightActive = hasActiveTask(right)
      if (leftActive !== rightActive) return leftActive ? 1 : -1
      return new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
    })
})

function uploadedAt(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function resolveIcon(fileType: string) {
  const type = fileType.toLowerCase()
  if (type === 'pdf') return IconFileTypePdf
  if (type === 'doc' || type === 'docx') return IconFileTypeDoc
  if (type === 'txt') return IconFileTypeTxt
  if (type === 'pptx' || type === 'ppt') return IconFileTypePpt
  if (type === 'xlsx' || type === 'xls') return IconFileSpreadsheet
  if (type === 'mp4' || type === 'video') return IconBrandYoutube
  if (type === 'link') return IconLink
  return IconFileDescription
}

function latestTask(resourceId: number) {
  return taskByResource.value.get(resourceId)
}

function fileTypeLabel(fileType: string) {
  return fileType === 'link' ? '网页' : fileType.toUpperCase()
}

function resourceStatus(resource: Resource) {
  const task = latestTask(resource.id)
  if (task?.status === 'running') return '抽取中'
  if (task?.status === 'pending') return '排队中'
  if (task?.status === 'failed') return '抽取失败'
  if (!supportsResourceExtraction(resource)) return '参考资料'
  if (isParsedResource(resource)) return '已解析'
  if (resource.parse_status === 'failed') return '解析失败'
  if (resource.parse_status === 'pending') return '解析中'
  return '待解析'
}

function statusState(resource: Resource) {
  const status = resourceStatus(resource)
  if (status === '已解析') return 'success'
  if (status === '抽取中' || status === '排队中' || status === '解析中') return 'active'
  if (status === '抽取失败' || status === '解析失败') return 'error'
  return 'neutral'
}

function candidateCount(resource: Resource) {
  const task = latestTask(resource.id)
  if (!task || !supportsResourceExtraction(resource)) return '—'
  return task.candidate_node_count > 0 ? String(task.candidate_node_count) : '—'
}

function resourcePreview(resource: Resource) {
  if (resource.preview_text?.trim()) {
    const preview = resource.preview_text.trim()
    if (hasActiveTask(resource)) return preview
    const concise = preview.replace(/^(?:本讲义介绍|本章讨论|本文介绍|本节介绍)/u, '')
    const characters = Array.from(concise)
    return characters.length > 17 ? `${characters.slice(0, 16).join('')}…` : concise
  }
  if (!supportsResourceExtraction(resource)) return '课件用于补充参考，可直接预览。'
  if (latestTask(resource.id)?.status === 'running') return '正在识别知识点与关系，完成后可进入审核。'
  if (latestTask(resource.id)?.status === 'pending') return '抽取任务正在排队，完成后会显示候选知识点。'
  if (latestTask(resource.id)?.status === 'failed') return '上次抽取未完成，可从更多操作中重新发起。'
  if (isParsedResource(resource)) return '内容已完成解析，可继续进行知识抽取。'
  return '文件上传后将解析正文，并生成可审核的知识点。'
}

function hasActiveTask(resource: Resource) {
  const status = latestTask(resource.id)?.status
  return status === 'running' || status === 'pending'
}

function extractionLabel(resource: Resource) {
  const status = latestTask(resource.id)?.status
  if (status === 'running') return '抽取中'
  if (status === 'pending') return '排队中'
  return '智能抽取'
}

function clearFilters() {
  searchQuery.value = ''
  selectedType.value = 'all'
}
</script>

<template>
  <div
    class="course-resource-list"
    :class="{ 'course-resource-list--compact': compact }"
  >
    <div
      v-if="!compact"
      class="course-resource-list__controls"
    >
      <label class="course-resource-search">
        <IconSearch aria-hidden="true" />
        <input
          v-model="searchQuery"
          type="search"
          aria-label="搜索课程资料"
          placeholder="搜索文件名、关键词..."
        >
      </label>

      <div
        class="course-resource-filters"
        role="group"
        aria-label="按资料类型筛选"
      >
        <button
          v-for="filter in filters"
          :key="filter.value"
          type="button"
          :aria-pressed="selectedType === filter.value"
          @click="selectedType = filter.value"
        >
          {{ filter.label }}
        </button>
      </div>

      <label class="course-resource-sort">
        <span class="sr-only">排序方式</span>
        <select
          v-model="sortOrder"
          aria-label="资源排序方式"
        >
          <option value="newest">按上传时间</option>
          <option value="name">文件名 A–Z</option>
          <option value="size">文件大小</option>
        </select>
      </label>
    </div>

    <div
      v-if="visibleResources.length"
      class="course-resource-table"
      role="table"
      aria-label="课程资料列表"
    >
      <div
        v-if="!compact"
        class="course-resource-table__head"
        role="row"
      >
        <span role="columnheader">文件名 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">类型 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">大小 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">上传时间 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">解析状态 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">知识点数 <IconArrowsSort aria-hidden="true" /></span>
        <span role="columnheader">操作</span>
      </div>

      <article
        v-for="resource in visibleResources"
        :key="resource.id"
        class="workspace-resource-row"
        :class="{
          'course-resource-row--compact': compact,
          'course-resource-row--active': hasActiveTask(resource),
        }"
        :title="resource.original_filename"
        role="row"
      >
        <div
          class="course-resource-row__info"
          role="cell"
        >
          <div
            class="workspace-resource-icon"
            :data-file-type="resource.file_type.toLowerCase()"
          >
            <component
              :is="resolveIcon(resource.file_type)"
              aria-hidden="true"
            />
          </div>

          <div class="course-resource-row__copy">
            <h4>{{ resource.original_filename }}</h4>
            <p class="course-resource-row__preview">
              {{ resourcePreview(resource) }}
            </p>
            <div class="course-resource-row__mobile-meta">
              {{ fileTypeLabel(resource.file_type) }}
              <span aria-hidden="true">·</span>
              {{ formatResourceSize(resource.file_size) }}
              <span aria-hidden="true">·</span>
              {{ uploadedAt(resource.created_at) }}
            </div>
          </div>
        </div>

        <span
          v-if="!compact"
          class="course-resource-row__type"
          role="cell"
        >
          {{ fileTypeLabel(resource.file_type) }}
        </span>
        <span
          v-if="!compact"
          class="course-resource-row__size"
          role="cell"
        >
          {{ formatResourceSize(resource.file_size) }}
        </span>
        <span
          v-if="!compact"
          class="course-resource-row__uploaded"
          role="cell"
        >
          {{ uploadedAt(resource.created_at) }}
        </span>
        <span
          class="course-resource-parse-status"
          :data-state="statusState(resource)"
          role="cell"
        >
          <span
            class="course-resource-parse-status__icon"
            aria-hidden="true"
          >
            <svg
              v-if="statusState(resource) === 'success'"
              class="course-resource-parse-status__check"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M3 8 6 11 13 5" />
            </svg>
            <IconLoader2
              v-else-if="statusState(resource) === 'active'"
              class="animate-spin"
            />
            <IconAlertCircle v-else-if="statusState(resource) === 'error'" />
            <IconFileText v-else />
          </span>
          {{ resourceStatus(resource) }}
        </span>
        <span
          v-if="!compact"
          class="course-resource-row__candidate-count"
          role="cell"
        >
          {{ candidateCount(resource) === '—' ? '—' : `${candidateCount(resource)} 个知识点` }}
        </span>

        <div
          class="course-resource-row__actions"
          role="cell"
        >
          <Button
            variant="ghost"
            size="sm"
            :disabled="openingId === resource.id"
            :aria-label="`${resourceActionLabel(resource.file_type)}资源 ${resource.original_filename}`"
            class="course-resource-preview-action"
            @click="$emit('open', resource)"
          >
            <span>{{ openingId === resource.id ? '打开中...' : '预览' }}</span>
            <IconArrowUpRight aria-hidden="true" />
          </Button>

          <DropdownMenu v-if="!compact">
            <DropdownMenuTrigger as-child>
              <Button
                variant="ghost"
                size="icon"
                class="course-resource-more-action"
                :aria-label="`更多操作：${resource.original_filename}`"
              >
                <IconDotsVertical aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem @select="$emit('open', resource)">
                <IconFileText aria-hidden="true" />
                打开资料
              </DropdownMenuItem>
              <DropdownMenuItem
                v-if="supportsResourceExtraction(resource)"
                :disabled="!isExtractableResource(resource) || extractingId === resource.id || hasActiveTask(resource)"
                @select="$emit('extract', resource)"
              >
                <IconSparkles aria-hidden="true" />
                {{ extractionLabel(resource) }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            v-else-if="supportsResourceExtraction(resource)"
            variant="secondary"
            size="sm"
            :disabled="!isExtractableResource(resource) || extractingId === resource.id || hasActiveTask(resource)"
            :aria-busy="extractingId === resource.id || latestTask(resource.id)?.status === 'running' ? 'true' : undefined"
            :aria-label="`${extractionLabel(resource)}：${resource.original_filename}`"
            @click="$emit('extract', resource)"
          >
            <IconSparkles
              aria-hidden="true"
              :class="{ 'animate-spin': extractingId === resource.id || latestTask(resource.id)?.status === 'running' }"
            />
            <span>{{ extractionLabel(resource) }}</span>
          </Button>
        </div>
      </article>
    </div>

    <div
      v-else
      class="course-resource-filter-empty"
      role="status"
    >
      <p>没有找到匹配的资料。</p>
      <Button
        v-if="searchQuery || selectedType !== 'all'"
        size="sm"
        variant="ghost"
        @click="clearFilters"
      >
        清除筛选
      </Button>
    </div>
  </div>
</template>
