<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseApi, graphApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Badge } from '../components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { vSmoothCorner } from '../directives/smoothCorner'
import { openUrlInNewTab } from '../lib/open-url'
import type { Course, KnowledgeNode, Resource } from '../types'

type NodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
  related?: KnowledgeNode[]
  contains?: KnowledgeNode[]
  contained_by?: KnowledgeNode[]
}

const NODE_TONES: Record<string, string> = {
  '概念': 'concept',
  '算法': 'algorithm',
  '模型': 'model',
  '应用': 'application',
  '章节': 'chapter',
}

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref('')
const node = ref<NodeDetail | null>(null)
const course = ref<Course | null>(null)
const resources = ref<Resource[]>([])
const openingResourceId = ref<number | null>(null)

const prerequisiteItems = computed(() => node.value?.prerequisites || [])
const successorItems = computed(() => [
  ...(node.value?.successors || []),
  ...(node.value?.applications || []),
  ...(node.value?.contains || []),
].filter((item, index, values) => values.findIndex((candidate) => candidate.id === item.id) === index))
const sortedResources = computed(() => [...resources.value].sort((a, b) => b.created_at.localeCompare(a.created_at)))
const nodeTone = computed(() => NODE_TONES[node.value?.type || ''] || 'default')

function formatSize(bytes: number) {
  if (!bytes) return '—'
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function resourceAction(resource: Resource) {
  if (resource.file_type === 'mp4') return '播放'
  if (resource.file_type === 'link') return '访问'
  return '预览'
}

function resourceTypeLabel(fileType: string) {
  if (fileType === 'link') return '网页链接'
  if (fileType === 'pptx') return '演示文稿'
  if (fileType === 'mp4') return '视频'
  if (fileType === 'pdf') return 'PDF 文档'
  if (fileType === 'docx') return 'Word 文档'
  return '课程资料'
}

function resourceTone(fileType: string) {
  if (fileType === 'link') return 'link'
  if (fileType === 'pptx') return 'presentation'
  if (fileType === 'mp4') return 'video'
  return 'document'
}

async function openResource(resource: Resource) {
  openingResourceId.value = resource.id
  error.value = ''
  try {
    const result = await resourceApi.open(resource)
    if (result.kind === 'external') {
      openUrlInNewTab(result.url)
      return
    }
    const objectUrl = URL.createObjectURL(result.blob)
    openUrlInNewTab(objectUrl)
  } catch (caught) {
    error.value = errorText(caught)
  } finally {
    openingResourceId.value = null
  }
}

let currentLoadId = 0
async function load() {
  const loadId = ++currentLoadId
  loading.value = true
  error.value = ''
  const nodeId = Number(route.params.nodeId)
  if (!Number.isFinite(nodeId) || nodeId <= 0) {
    node.value = null
    course.value = null
    resources.value = []
    loading.value = false
    return
  }
  try {
    const nodeData = await graphApi.node(nodeId)
    if (loadId !== currentLoadId) return
    const [courseData, resourceData] = await Promise.all([
      courseApi.detail(nodeData.course_id),
      resourceApi.list(nodeData.course_id),
    ])
    if (loadId !== currentLoadId) return
    node.value = nodeData
    course.value = courseData
    resources.value = resourceData.items
  } catch (err) {
    if (loadId === currentLoadId) {
      error.value = errorText(err)
    }
  } finally {
    if (loadId === currentLoadId) {
      loading.value = false
    }
  }
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer
        class="node-page-container"
        :data-node-tone="nodeTone"
      >
        <ErrorState
          v-if="error && !node"
          class="mb-4"
          :message="error"
          show-retry
          @retry="load"
        >
          <template #actions>
            <AppButton
              size="sm"
              variant="secondary"
              @click="router.push('/courses')"
            >
              返回课程管理
            </AppButton>
          </template>
        </ErrorState>
        <!-- Node Detail Skeleton -->
        <div
          v-else-if="loading"
          class="space-y-6"
          aria-label="加载知识点"
          aria-live="polite"
          aria-busy="true"
        >
          <div class="flex items-center justify-between gap-4">
            <div class="space-y-2">
              <Skeleton class="h-6 w-52 rounded-lg" />
              <Skeleton class="h-4 w-80 rounded-md" />
            </div>
            <Skeleton class="h-9 w-32 rounded-xl" />
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4 min-h-[300px]">
              <Skeleton class="h-5 w-28 rounded-lg" />
              <Skeleton class="h-4 w-full rounded-md" />
              <Skeleton class="h-4 w-5/6 rounded-md" />
            </div>
            <div class="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4 min-h-[300px]">
              <Skeleton class="h-5 w-28 rounded-lg" />
              <Skeleton class="h-10 w-full rounded-xl" />
              <Skeleton class="h-10 w-full rounded-xl" />
            </div>
          </div>
        </div>
        <EmptyState
          v-else-if="!node"
          title="知识点不存在"
          description="当前节点不存在，或还没有进入正式知识图谱。"
        />
        <template v-else>
          <ErrorState
            v-if="error"
            class="mb-4"
            :message="error"
          />
          <PageHeader
            :eyebrow="`${course?.name || `课程 #${node.course_id}`} · ${node.chapter || '课程知识'}`"
            :title="node.name"
            description="按知识说明、前置关系和课程资源完成学习，再进入推荐的下一步。"
          >
            <template #leading>
              <span class="node-hero-icon"><AppIcon
                name="relation"
                :size="37"
              /></span>
            </template>
            <template #actions>
              <StatusBadge
                :value="node.type"
                tone="info"
              />
              <AppActionLink
                :to="`/learning-path/${node.id}`"
                label="生成学习路径"
                icon="path"
              >
                生成学习路径
              </AppActionLink>
            </template>
          </PageHeader>

          <section
            v-smooth-corner
            class="node-learning-flow"
          >
            <div class="node-primary-column">
              <section class="node-learning-section node-definition-panel">
                <div class="node-learning-content">
                  <h2>知识说明</h2>
                  <p class="node-description">
                    {{ node.description || '当前知识点还没有补充说明。' }}
                  </p>
                  <ul
                    v-if="node.keywords?.length"
                    class="node-keyword-list"
                  >
                    <li
                      v-for="keyword in node.keywords"
                      :key="keyword"
                    >
                      <Badge
                        variant="secondary"
                        class="px-3 py-1 text-xs font-medium rounded-full bg-secondary/80 text-secondary-foreground"
                      >
                        {{ keyword }}
                      </Badge>
                    </li>
                  </ul>
                </div>
              </section>

              <section class="node-learning-section">
                <div class="node-learning-content">
                  <div class="node-panel-heading">
                    <div><h2>学习资源</h2></div>
                    <span>{{ sortedResources.length }} 项</span>
                  </div>
                  <div
                    v-if="sortedResources.length"
                    class="node-resource-list"
                  >
                    <AppButton
                      v-for="resource in sortedResources"
                      :key="resource.id"
                      class="node-resource-action"
                      size="block"
                      variant="secondary-outline"
                      :label="`${resourceAction(resource)}资源 ${resource.original_filename}`"
                      :loading="openingResourceId === resource.id"
                      @click="openResource(resource)"
                    >
                      <span class="node-resource-row">
                        <span
                          class="node-resource-icon"
                          :data-tone="resourceTone(resource.file_type)"
                        >
                          <AppIcon :name="resource.file_type === 'mp4' ? 'play' : resource.file_type === 'link' ? 'arrowUpRight' : 'file'" />
                        </span>
                        <span><strong>{{ resource.original_filename }}</strong><small>{{ resourceTypeLabel(resource.file_type) }} · {{ formatSize(resource.file_size) }}</small></span>
                        <AppIcon
                          name="next"
                          :size="14"
                        />
                      </span>
                    </AppButton>
                  </div>
                  <EmptyState
                    v-else
                    title="暂无学习资源"
                    description="课程资料上传后会显示在这里。"
                  />
                </div>
              </section>
            </div>

            <aside class="node-context-column">
              <section class="node-learning-section">
                <div class="node-learning-content">
                  <div class="node-panel-heading">
                    <div><h2>前置关系</h2></div>
                    <span>{{ prerequisiteItems.length }} 个知识点</span>
                  </div>
                  <div
                    v-if="prerequisiteItems.length"
                    class="node-relation-grid"
                  >
                    <AppCardLink
                      v-for="item in prerequisiteItems"
                      :key="item.id"
                      :to="`/nodes/${item.id}`"
                      :label="`打开前置知识点 ${item.name}`"
                    >
                      <span class="node-relation-chip prerequisite"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small><AppIcon
                        name="next"
                        :size="14"
                      /></span>
                    </AppCardLink>
                  </div>
                  <p
                    v-else
                    class="node-muted"
                  >
                    当前知识点没有前置要求，可以直接开始。
                  </p>
                </div>
              </section>

              <section class="node-learning-section node-next-section">
                <div class="node-learning-content">
                  <h2>下一步</h2>
                  <p>{{ successorItems.length ? '选择后续知识继续探索，或生成包含前置关系的完整学习路径。' : '当前没有后续知识，可以生成学习路径巩固前置内容。' }}</p>
                  <div
                    v-if="successorItems.length"
                    class="node-relation-grid"
                  >
                    <AppCardLink
                      v-for="item in successorItems"
                      :key="item.id"
                      :to="`/nodes/${item.id}`"
                      :label="`继续学习 ${item.name}`"
                    >
                      <span class="node-relation-chip successor"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small><AppIcon
                        name="next"
                        :size="14"
                      /></span>
                    </AppCardLink>
                  </div>
                </div>
              </section>
            </aside>
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
