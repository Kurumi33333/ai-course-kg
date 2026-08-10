<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { courseApi, graphApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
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

const route = useRoute()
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

async function load() {
  loading.value = true
  error.value = ''
  node.value = null
  const nodeId = Number(route.params.nodeId)
  if (!Number.isFinite(nodeId) || nodeId <= 0) {
    loading.value = false
    return
  }
  try {
    node.value = await graphApi.node(nodeId)
    const [courseData, resourceData] = await Promise.all([
      courseApi.detail(node.value.course_id),
      resourceApi.list(node.value.course_id),
    ])
    course.value = courseData
    resources.value = resourceData.items
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="node-page-container">
        <div class="node-breadcrumb">
          <span>知识图谱</span><AppIcon
            name="next"
            :size="13"
          /><span>知识点详情</span>
        </div>
        <ErrorState
          v-if="error && !node"
          class="mb-4"
          :message="error"
        />
        <LoadingState
          v-else-if="loading"
          label="加载知识点"
        />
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
          <header class="node-detail-hero">
            <span class="node-hero-icon"><AppIcon
              name="relation"
              :size="37"
            /></span>
            <div class="node-hero-copy">
              <span class="node-eyebrow">{{ course?.name || `课程 #${node.course_id}` }} · {{ node.chapter || '课程知识' }}</span>
              <div>
                <h1>{{ node.name }}</h1><StatusBadge
                  :value="node.type"
                  tone="info"
                />
              </div>
              <p>按知识说明、前置关系和课程资源完成学习，再进入推荐的下一步。</p>
            </div>
          </header>

          <section class="node-learning-flow">
            <section class="node-learning-section node-definition-panel">
              <div class="node-learning-index">
                01
              </div>
              <div class="node-learning-content">
                <span class="section-eyebrow">知识说明</span>
                <h2>{{ node.name }}</h2>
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
                    {{ keyword }}
                  </li>
                </ul>
              </div>
            </section>

            <section class="node-learning-section">
              <div class="node-learning-index">
                02
              </div>
              <div class="node-learning-content">
                <div class="node-panel-heading">
                  <div><span class="section-eyebrow">学习准备</span><h2>前置关系</h2></div>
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

            <section class="node-learning-section">
              <div class="node-learning-index">
                03
              </div>
              <div class="node-learning-content">
                <div class="node-panel-heading">
                  <div><span class="section-eyebrow">配套材料</span><h2>学习资源</h2></div>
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

            <section class="node-learning-section node-next-section">
              <div class="node-learning-index">
                04
              </div>
              <div class="node-learning-content">
                <span class="section-eyebrow">继续学习</span>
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
                <AppActionLink
                  class="node-path-action"
                  :to="`/learning-path/${node.id}`"
                  label="生成学习路径"
                  icon="path"
                >
                  生成学习路径
                </AppActionLink>
              </div>
            </section>
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
