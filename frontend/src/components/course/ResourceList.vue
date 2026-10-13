<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowUpDown,
  Search,
} from '@/components/icons/lucide-motion-adapter'
import type { ExtractionTask, Resource } from '../../types'
import { isResourceExtractionActive } from '../../domain/resourceModel'
import { dateTimestamp } from '../../lib/dateFormat'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import AnimatedList from '../motion/AnimatedList.vue'
import ResourceListRow from './ResourceListRow.vue'
import { Button } from '../ui/button'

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
      return dateTimestamp(right.created_at) - dateTimestamp(left.created_at)
    })
})

const resourceKey = (resource: Resource) => resource.id

function latestTask(resourceId: number) {
  return taskByResource.value.get(resourceId)
}

function hasActiveTask(resource: Resource) {
  return isResourceExtractionActive(latestTask(resource.id))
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
        <Search aria-hidden="true" />
        <input
          v-model="searchQuery"
          type="search"
          aria-label="搜索课程资料"
          placeholder="搜索文件名、关键词..."
        >
      </label>

      <div class="course-resource-type-filter">
        <AppSelectControl
          :model-value="selectedType"
          :options="filters"
          aria-label="按资料类型筛选"
          @update:model-value="selectedType = $event"
        />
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
      class="course-resource-table"
      role="table"
      aria-label="课程资料列表"
    >
      <div
        v-if="!compact && props.resources.length"
        class="course-resource-table__head"
        role="row"
      >
        <span role="columnheader">文件名 <ArrowUpDown aria-hidden="true" /></span>
        <span role="columnheader">类型 <ArrowUpDown aria-hidden="true" /></span>
        <span role="columnheader">大小 <ArrowUpDown aria-hidden="true" /></span>
        <span role="columnheader">上传时间 <ArrowUpDown aria-hidden="true" /></span>
        <span role="columnheader">解析状态 <ArrowUpDown aria-hidden="true" /></span>
        <span role="columnheader">知识点数 <ArrowUpDown aria-hidden="true" /></span>
        <span
          class="course-resource-table__actions-heading"
          role="columnheader"
        >操作</span>
      </div>

      <AnimatedList
        :items="visibleResources"
        :get-key="resourceKey"
        as="div"
        role="rowgroup"
      >
        <template #default="{ item: resource }">
          <ResourceListRow
            :resource="resource"
            :task="latestTask(resource.id)"
            :extracting-id="extractingId"
            :opening-id="openingId"
            :compact="compact"
            @extract="$emit('extract', $event)"
            @open="$emit('open', $event)"
          />
        </template>
      </AnimatedList>
    </div>

    <div
      v-if="!visibleResources.length"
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

<style scoped src="./ResourceList.css" />
