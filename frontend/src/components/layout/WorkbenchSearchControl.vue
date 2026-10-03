<script setup lang="ts">
import { computed, watch } from 'vue'
import { IconArrowRight, IconBook2, IconClock, IconSearch } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Spinner } from '@/components/ui/spinner'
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
} = useKnowledgeSearch({
  syncRoute: false,
  includeGraph: false,
  initialCourseId: props.currentCourseId,
})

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
  <div class="dashboard-search-control relative inline-flex min-w-0 select-none">
    <Button
      type="button"
      variant="ghost"
      class="dashboard-search-surface dashboard-search-trigger-button cursor-pointer text-left"
      aria-label="搜索当前课程知识点"
      aria-haspopup="dialog"
      :aria-expanded="props.open"
      @click="emit('open')"
    >
      <IconSearch
        class="dashboard-search-trigger-icon shrink-0"
        aria-hidden="true"
      />
      <span class="dashboard-search-trigger-label min-w-0 flex-1 truncate">
        搜索课程知识点…
      </span>
      <span
        class="dashboard-search-action-slot shrink-0"
        aria-hidden="true"
      >
        <kbd class="dashboard-search-shortcut">Ctrl K</kbd>
      </span>
    </Button>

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
                <span class="block truncate font-medium">{{ item.name }}</span>
                <span class="mt-0.5 block truncate text-xs text-muted-foreground">
                  {{ item.chapter || currentCourse?.name || '课程知识点' }}
                </span>
              </span>
              <span class="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                {{ item.relation_type || item.type }}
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
              aria-hidden="true"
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
  </div>
</template>

<style>
.dashboard-search-control {
  --dashboard-search-width: var(--workbench-header-search-width);
  --dashboard-search-height: var(--workbench-header-control-size);
  --dashboard-search-padding: var(--workbench-header-search-padding);
  --dashboard-search-icon-size: var(--page-chrome-search-icon-size);
  --dashboard-search-icon-gap: 10px;
  width: var(--dashboard-search-width);
  max-width: 100%;
  height: var(--dashboard-search-height);
  min-height: var(--dashboard-search-height);
  flex: 0 1 var(--dashboard-search-width);
  color: var(--workbench-header-foreground);
}

.dashboard-search-surface {
  box-sizing: border-box;
  display: inline-flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  align-items: center;
  gap: var(--dashboard-search-icon-gap);
  padding: 0 var(--dashboard-search-padding);
  border: 1px solid var(--workbench-header-border);
  border-radius: var(--kg-apple-radius-pill);
  background: var(--workbench-header-surface);
  color: var(--workbench-header-foreground);
  -webkit-backdrop-filter: blur(var(--workbench-header-blur));
  backdrop-filter: blur(var(--workbench-header-blur));
  box-shadow: var(--swiss-shadow-xs);
  transition: background-color var(--swiss-duration-fast) var(--swiss-easing-default),
    border-color var(--swiss-duration-fast) var(--swiss-easing-default),
    color var(--swiss-duration-fast) var(--swiss-easing-default);
}

.dashboard-search-trigger-button {
  justify-content: flex-start;
  outline: none;
}

.dashboard-search-trigger-button:active {
  background: var(--workbench-header-surface-hover);
  transition-duration: 0ms;
}

.dashboard-search-trigger-button:focus-visible {
  border-color: var(--workbench-header-accent);
  outline: 2px solid color-mix(in srgb, var(--workbench-header-accent) 55%, transparent);
  outline-offset: 2px;
}

.dashboard-search-trigger-icon {
  position: absolute;
  inset-inline-start: var(--dashboard-search-padding);
  inset-block-start: 50%;
  width: var(--dashboard-search-icon-size);
  height: var(--dashboard-search-icon-size);
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--workbench-header-muted);
}

.dashboard-search-trigger-label {
  padding-inline-start: calc(var(--dashboard-search-icon-size) + var(--dashboard-search-icon-gap));
  color: var(--workbench-header-muted);
  font-family: inherit;
  font-size: var(--type-body-sm);
  font-weight: var(--swiss-weight-normal, 400);
  line-height: 1.3333;
  letter-spacing: normal;
}

.dashboard-search-action-slot {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: max-content;
  height: 100%;
  flex: 0 0 auto;
}

.dashboard-search-shortcut {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 6px;
  border: 1px solid var(--workbench-header-border);
  border-radius: var(--kg-apple-radius-compact);
  background: var(--workbench-header-surface-hover);
  color: var(--workbench-header-muted);
  font-family: var(--swiss-font-mono);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  text-transform: none;
}

@media (max-width: 767px) {
  .dashboard-search-control {
    width: var(--workbench-header-control-size);
    flex-basis: var(--workbench-header-control-size);
  }

  .dashboard-search-surface {
    justify-content: center;
    padding-inline: 0;
  }

  .dashboard-search-trigger-icon {
    inset-inline-start: 50%;
    transform: translate(-50%, -50%);
  }

  .dashboard-search-trigger-label,
  .dashboard-search-shortcut {
    display: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .dashboard-search-surface {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
