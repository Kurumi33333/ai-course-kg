<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { IconBookmark, IconDownload } from '@/components/icons/lucide-motion-adapter'
import PageHeader from '../components/app/PageHeader.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LearningPathOverview from '../components/learning/LearningPathOverview.vue'
import LearningPathTimeline from '../components/learning/LearningPathTimeline.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { Button } from '../components/ui/button'
import { useLearningPathWorkspace } from '../composables/useLearningPathWorkspace'
import { courseRoutes, nodeRoutes, routePaths } from '../lib/routes'
import { learningPathStorageKey } from '../lib/storageKeys'
import { appConfig } from '../config'

const { loading, error, selectedNodeId, courseId, pathResult, load } = useLearningPathWorkspace()
const saved = ref(false)
const exportedUrl = ref<string | null>(null)
let exportTimer: number | null = null

const pathNodes = computed(() => pathResult.value?.path ?? [])
const firstPathNode = computed(() => pathNodes.value[0] ?? null)
const targetNode = computed(() => {
  const lastNode = pathNodes.value.at(-1)
  return lastNode && lastNode.node_id === pathResult.value?.target_node_id ? lastNode : null
})
const prerequisiteCount = computed(() => Math.max(pathNodes.value.length - 1, 0))
const chapterCount = computed(() => new Set(pathNodes.value.map((node) => node.chapter).filter(Boolean)).size)
const pathSummary = computed(() => {
  const first = pathNodes.value[0]?.label
  const target = targetNode.value?.label
  if (!target) return '按正式前置关系逐步完成学习。'
  if (pathNodes.value.length === 1) return '当前目标无需先修，可直接开始学习。'
  if (!first) return `按正式前置关系逐步抵达“${target}”。`
  return `从“${first}”开始，依次完成 ${prerequisiteCount.value} 个先修知识点，最终抵达“${target}”。`
})
const savedPathKey = computed(() => learningPathStorageKey(courseId.value, selectedNodeId.value))

function loadSavedState() {
  saved.value = false
  if (!selectedNodeId.value || !courseId.value) return
  try {
    saved.value = localStorage.getItem(savedPathKey.value) === 'true'
  } catch {
    saved.value = false
  }
}

function toggleSavedState() {
  saved.value = !saved.value
  try {
    if (saved.value) localStorage.setItem(savedPathKey.value, 'true')
    else localStorage.removeItem(savedPathKey.value)
  } catch {
    // Persistence is best effort when storage is unavailable.
  }
}

function releaseExportUrl() {
  if (!exportedUrl.value) return
  URL.revokeObjectURL(exportedUrl.value)
  exportedUrl.value = null
  exportTimer = null
}

function exportPath() {
  if (!pathNodes.value.length) return
  releaseExportUrl()
  const content = pathNodes.value.map((node, index) => `${index + 1}. ${node.label}（${node.type}）`).join('\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  exportedUrl.value = url
  const link = document.createElement('a')
  link.href = url
  link.download = `${targetNode.value?.label || '学习目标'}学习路径.txt`
  link.click()
  exportTimer = window.setTimeout(releaseExportUrl, appConfig.exportReleaseDelayMs)
}

watch([courseId, selectedNodeId], loadSavedState, { immediate: true })
onBeforeUnmount(() => {
  if (exportTimer !== null) window.clearTimeout(exportTimer)
  releaseExportUrl()
})
</script>

<template>
  <MotionPage>
    <main class="workspace-page learning-path-page">
      <PageHeader
        title="学习路径"
        description="按知识图谱中的前置关系，逐步抵达当前目标。"
      >
        <template #actions>
          <div
            v-if="pathNodes.length"
            class="learning-path-actions"
          >
            <Button
              variant="ghost"
              :aria-label="saved ? '已标记本次学习路径' : '标记本次学习路径'"
              :aria-pressed="saved"
              @click="toggleSavedState"
            >
              <IconBookmark
                class="size-4"
                :class="{ 'fill-current': saved }"
              />
              <span>{{ saved ? '已标记' : '标记路径' }}</span>
            </Button>
            <Button
              variant="ghost"
              @click="exportPath"
            >
              <IconDownload class="size-4" />
              <span>导出路径</span>
            </Button>
          </div>
        </template>
      </PageHeader>

      <ErrorState
        v-if="error"
        class="mb-4"
        :message="error"
        show-retry
        @retry="load"
      />

      <LoadingState
        v-else-if="loading"
        placement="page"
        label="正在加载学习路径..."
      />

      <EmptyState
        v-else-if="!pathResult || !pathNodes.length"
        icon="path"
        title="暂无可用推荐路径"
        description="当前目标没有正式前置关系，系统无法生成学习路径。请先从知识图谱选择有前置关系的知识点。"
      >
        <AppActionLink
          :to="courseId ? courseRoutes.graph(courseId) : routePaths.courses"
          label="从知识图谱选择目标"
          icon="graph"
        >
          从知识图谱选择目标
        </AppActionLink>
      </EmptyState>

      <template v-else>
        <WorkspaceColumns
          class="learning-path-workspace"
          context-label="学习路径概览"
        >
          <LearningPathTimeline
            :path-nodes="pathNodes"
            :target-node-id="targetNode?.node_id"
          />
          <template #context>
            <LearningPathOverview
              :prerequisite-count="prerequisiteCount"
              :chapter-count="chapterCount"
              :target-node="targetNode"
              :summary="pathSummary"
            >
              <template #actions>
                <AppActionLink
                  v-if="firstPathNode"
                  :to="nodeRoutes.detail(firstPathNode.node_id)"
                  :label="pathNodes.length === 1 ? '开始学习目标' : '开始学习路径'"
                  icon="play"
                >
                  {{ pathNodes.length === 1 ? '开始学习' : '开始第一步' }}
                </AppActionLink>
              </template>
            </LearningPathOverview>
          </template>
        </WorkspaceColumns>
      </template>
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/learning-path.css"></style>
