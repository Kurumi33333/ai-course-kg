<script setup lang="ts">
import { computed, watch } from 'vue'
import { IconArrowRight, IconBook2, IconClock } from '@/components/icons/lucide-motion-adapter'
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Spinner } from '@/components/ui/spinner'
import SearchTextHighlight from './SearchTextHighlight.vue'
import { useKnowledgeSearch } from '../../composables/useKnowledgeSearch'

const props = withDefaults(defineProps<{
  open: boolean
  currentCourseId?: number
}>(), {
  currentCourseId: undefined,
})

const emit = defineEmits<{
  open: []
  close: []
}>()

const {
  applySuggestion,
  changeCourseScope,
  currentCourse,
  error,
  loading,
  openNode,
  query,
  results,
  searched,
  searchSuggestions,
  selectedCourseId,
} = useKnowledgeSearch(props.currentCourseId)

const trimmedQuery = computed(() => query.value.trim())

watch(() => props.currentCourseId, (courseId) => {
  const nextId = courseId ?? null
  if (selectedCourseId.value === nextId) return
  selectedCourseId.value = nextId
  void changeCourseScope()
})

watch(() => props.open, (open) => {
  if (!open) query.value = ''
})

function handleDialogOpenChange(open: boolean) {
  if (open) emit('open')
  else emit('close')
}

function selectResult(nodeId: number) {
  emit('close')
  openNode(nodeId)
}

function selectSuggestion(value: string) {
  void applySuggestion(value)
}
</script>

<template>
  <CommandDialog
    :open="props.open"
    title="搜索知识点"
    description="输入关键词，实时搜索当前课程正式图谱中的知识点。"
    content-class="sm:max-w-2xl"
    @update:open="handleDialogOpenChange"
  >
    <Command
      :should-filter="false"
      class="rounded-none"
    >
      <CommandInput
        v-model="query"
        aria-label="搜索当前课程知识点"
        placeholder="搜索知识点、章节或关键词…"
        class="h-11"
      />
      <CommandList class="max-h-[min(420px,60vh)] p-1">
        <div class="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
          <IconBook2
            class="size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span class="truncate">搜索范围：{{ currentCourse?.name || '当前课程' }}</span>
        </div>

        <CommandGroup
          v-if="!trimmedQuery && searchSuggestions.length"
          heading="最近搜索"
        >
          <CommandItem
            v-for="suggestion in searchSuggestions"
            :key="suggestion"
            :value="suggestion"
            @select="selectSuggestion(suggestion)"
          >
            <IconClock
              class="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1 truncate">{{ suggestion }}</span>
            <IconArrowRight
              class="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </CommandItem>
        </CommandGroup>

        <p
          v-if="!trimmedQuery && !searchSuggestions.length"
          class="px-3 py-5 text-center text-sm text-muted-foreground"
        >
          输入知识点或章节名称，结果会实时更新。
        </p>

        <CommandGroup
          v-if="trimmedQuery && !loading && !error && results.length"
          :heading="currentCourse?.name || '搜索结果'"
        >
          <CommandItem
            v-for="item in results"
            :key="item.node_id"
            :value="`${item.name} ${item.chapter || ''} ${item.type}`"
            class="min-h-12 py-2"
            @select="selectResult(item.node_id)"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">
                <SearchTextHighlight
                  :text="item.name"
                  :query="trimmedQuery"
                />
              </span>
              <span class="mt-0.5 block truncate text-xs text-muted-foreground">
                <SearchTextHighlight
                  :text="item.chapter || currentCourse?.name || '课程知识点'"
                  :query="trimmedQuery"
                />
              </span>
            </span>
            <span class="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              <SearchTextHighlight
                :text="item.relation_type || item.type"
                :query="trimmedQuery"
              />
            </span>
            <IconArrowRight
              class="size-4 text-muted-foreground"
              aria-hidden="true"
            />
          </CommandItem>
        </CommandGroup>

        <div
          v-if="loading"
          class="flex items-center justify-center gap-2 px-3 py-4 text-sm text-muted-foreground"
          role="status"
        >
          <Spinner
            class="size-4"
          />
          <span>正在搜索…</span>
        </div>
        <p
          v-else-if="error"
          class="px-3 py-4 text-center text-sm text-destructive"
          role="alert"
        >
          {{ error }}
        </p>
        <p
          v-else-if="trimmedQuery && searched && !results.length"
          class="px-3 py-5 text-center text-sm text-muted-foreground"
        >
          {{ currentCourse ? '没有匹配的知识点。试试更短的关键词。' : '当前没有可搜索的课程知识图谱。' }}
        </p>
      </CommandList>
    </Command>
  </CommandDialog>
</template>
