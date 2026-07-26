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
import AppTab from '../components/primitives/AppTab.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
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
const activeTab = ref('概览')
const tabs = ['概览', '关系', '资源', '笔记']

const prerequisiteItems = computed(() => node.value?.prerequisites || [])
const successorItems = computed(() => [
  ...(node.value?.successors || []),
  ...(node.value?.applications || []),
  ...(node.value?.contains || []),
].filter((item, index, values) => values.findIndex((candidate) => candidate.id === item.id) === index))
const allRelations = computed(() => [...prerequisiteItems.value, ...successorItems.value, ...(node.value?.related || []), ...(node.value?.contained_by || [])])
const formattedCreated = computed(() => node.value?.created_at ? node.value.created_at.slice(0, 10) : '—')
const formattedUpdated = computed(() => node.value?.updated_at ? node.value.updated_at.slice(0, 10) : '—')
const heat = computed(() => Math.min(99, 72 + allRelations.value.length * 3))
const sortedResources = computed(() => [...resources.value].sort((a, b) => a.created_at.localeCompare(b.created_at)))
const visibleResources = computed(() => sortedResources.value.slice(0, 4))
const creationLabel = computed(() => node.value?.created_by_ai ? 'AI 抽取并审核' : '人工创建')
const knowledgeId = computed(() => node.value ? `KN-${String(node.value.id).padStart(6, '0')}` : '—')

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

async function load() {
  loading.value = true
  error.value = ''
  node.value = null
  activeTab.value = '概览'
  const nodeId = Number(route.params.nodeId)
  if (!Number.isFinite(nodeId) || nodeId <= 0) { loading.value = false; return }
  try {
    node.value = await graphApi.node(nodeId)
    const [courseData, resourceData] = await Promise.all([courseApi.detail(node.value.course_id), resourceApi.list(node.value.course_id)])
    course.value = courseData
    resources.value = resourceData.items
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="node-page-container">
        <div class="node-breadcrumb"><span>知识图谱</span><AppIcon name="next" :size="13" /><span>知识点详情</span></div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-else-if="loading" label="加载知识点" />
        <EmptyState v-else-if="!node" title="知识点不存在" description="当前节点不存在，或还没有进入正式知识图谱。" />
        <template v-else>
          <header class="node-detail-hero">
            <span class="node-hero-icon"><AppIcon name="relation" :size="37" /></span>
            <div class="node-hero-copy">
              <span class="node-eyebrow">知识点档案</span>
              <div><h1>{{ node.name }}</h1><StatusBadge :value="node.type" tone="info" /></div>
              <p>{{ node.description || '暂无描述' }}</p>
              <div class="node-hero-meta">
                <span><AppIcon name="course" :size="14" />{{ course?.name || `课程 #${node.course_id}` }}</span>
                <span><AppIcon name="book" :size="14" />{{ node.chapter || '课程知识' }}</span>
              </div>
            </div>
            <div class="node-hero-actions">
              <AppActionLink :to="`/learning-path/${node.id}`" label="加入学习路径" icon="add">加入学习路径</AppActionLink>
              <AppButton icon="bookmark" size="icon" variant="secondary" label="收藏知识点" />
            </div>
          </header>

          <section class="node-stat-grid" aria-label="知识点概览">
            <article class="node-stat-card">
              <span><AppIcon name="relation" /></span>
              <div><strong>{{ allRelations.length }}</strong><small>关联知识</small></div>
            </article>
            <article class="node-stat-card" data-tone="purple">
              <span><AppIcon name="resource" /></span>
              <div><strong>{{ resources.length }}</strong><small>课程资源</small></div>
            </article>
            <article class="node-stat-card" data-tone="amber">
              <span><AppIcon name="stats" /></span>
              <div><strong>{{ heat }}</strong><small>知识热度</small></div>
            </article>
          </section>

          <nav class="node-tabs" aria-label="知识点内容">
            <AppTab v-for="tab in tabs" :key="tab" :active="activeTab === tab" @click="activeTab = tab">{{ tab }}</AppTab>
          </nav>

          <section v-if="activeTab === '概览'" class="node-overview-grid">
            <div class="node-main-stack">
              <article class="node-panel node-definition-panel">
                <span class="section-eyebrow">核心定义</span>
                <h2>{{ node.name }}</h2>
                <p class="node-description">{{ node.description || '暂无描述' }}</p>
                <ul v-if="node.keywords?.length" class="node-keyword-list">
                  <li v-for="keyword in node.keywords" :key="keyword">{{ keyword }}</li>
                </ul>
              </article>

              <article class="node-panel node-relations-panel">
                <div class="node-panel-heading">
                  <div><span class="section-eyebrow">知识结构</span><h2>关联知识</h2></div>
                  <span>{{ allRelations.length }} 个关系</span>
                </div>
                <section class="node-relation-section">
                  <h3>前置知识（{{ prerequisiteItems.length }}）</h3>
                  <div v-if="prerequisiteItems.length" class="node-relation-grid">
                    <AppCardLink v-for="item in prerequisiteItems" :key="item.id" :to="`/nodes/${item.id}`" :label="`打开知识点 ${item.name}`">
                      <span class="node-relation-chip prerequisite"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small><AppIcon name="next" :size="14" /></span>
                    </AppCardLink>
                  </div>
                  <p v-else class="node-muted">暂无前置知识，可以直接从当前知识点开始。</p>
                </section>
                <section class="node-relation-section successor">
                  <h3>后续知识（{{ successorItems.length }}）</h3>
                  <div v-if="successorItems.length" class="node-relation-grid">
                    <AppCardLink v-for="item in successorItems" :key="item.id" :to="`/nodes/${item.id}`" :label="`打开知识点 ${item.name}`">
                      <span class="node-relation-chip successor"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small><AppIcon name="next" :size="14" /></span>
                    </AppCardLink>
                  </div>
                  <p v-else class="node-muted">暂无后续知识。</p>
                </section>
              </article>
            </div>

            <aside class="node-side-stack">
              <article class="node-panel">
                <div class="node-panel-heading"><div><span class="section-eyebrow">档案信息</span><h2>基本信息</h2></div></div>
                <dl class="node-info-list">
                  <div><dt>所属课程</dt><dd class="node-link-value">{{ course?.name || `课程 #${node.course_id}` }}</dd></div>
                  <div><dt>知识章节</dt><dd>{{ node.chapter || '课程知识' }}</dd></div>
                  <div><dt>创建方式</dt><dd>{{ creationLabel }}</dd></div>
                  <div><dt>创建时间</dt><dd>{{ formattedCreated }}</dd></div>
                  <div><dt>更新时间</dt><dd>{{ formattedUpdated }}</dd></div>
                  <div><dt>知识点 ID</dt><dd>{{ knowledgeId }}</dd></div>
                </dl>
              </article>

              <article class="node-panel">
                <div class="node-panel-heading"><div><span class="section-eyebrow">学习提示</span><h2>学习建议</h2></div></div>
                <div class="node-suggestion-list">
                  <div><AppIcon name="target" /><span><strong>先建立前置认知</strong><small>{{ prerequisiteItems.slice(0, 2).map((item) => item.name).join('、') || '当前知识点没有前置要求' }}</small></span></div>
                  <div><AppIcon name="book" /><span><strong>配合课程资源</strong><small>结合讲义、视频与证据文本学习</small></span></div>
                  <div><AppIcon name="stats" /><span><strong>沿关系继续探索</strong><small>通过后续知识巩固理解</small></span></div>
                </div>
              </article>

              <article class="node-panel">
                <div class="node-panel-heading"><div><span class="section-eyebrow">学习材料</span><h2>相关资源</h2></div><span>{{ resources.length }} 项</span></div>
                <div v-if="visibleResources.length" class="node-resource-list">
                  <AppCardLink
                    v-for="resource in visibleResources"
                    :key="resource.id"
                    :to="{ path: `/courses/${node.course_id}`, hash: '#resources' }"
                    :label="`${resourceAction(resource)}资源 ${resource.original_filename}`"
                  >
                    <span class="node-resource-row">
                      <span class="node-resource-icon" :class="`is-${resource.file_type}`"><AppIcon :name="resource.file_type === 'mp4' ? 'play' : resource.file_type === 'link' ? 'arrowUpRight' : 'file'" /></span>
                      <span><strong>{{ resource.original_filename }}</strong><small>{{ resource.created_at.slice(0, 10) }} · {{ formatSize(resource.file_size) }}</small></span>
                      <AppIcon name="next" :size="14" />
                    </span>
                  </AppCardLink>
                </div>
                <EmptyState v-else title="暂无相关资源" />
              </article>
            </aside>
          </section>

          <section v-else-if="activeTab === '关系'" class="node-panel node-tab-panel">
            <div class="node-panel-heading"><div><span class="section-eyebrow">知识结构</span><h2>全部知识关系</h2></div><span>{{ allRelations.length }} 个关系</span></div>
            <div v-if="allRelations.length" class="node-relation-grid">
              <AppCardLink v-for="item in allRelations" :key="item.id" :to="`/nodes/${item.id}`" :label="`打开知识点 ${item.name}`">
                <span class="node-relation-chip prerequisite"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small><AppIcon name="next" :size="14" /></span>
              </AppCardLink>
            </div>
            <EmptyState v-else title="暂无关系" />
          </section>
          <section v-else-if="activeTab === '资源'" class="node-panel node-tab-panel">
            <div class="node-panel-heading"><div><span class="section-eyebrow">学习材料</span><h2>相关课程资源</h2></div><span>{{ resources.length }} 项</span></div>
            <div v-if="sortedResources.length" class="node-resource-list">
              <AppCardLink
                v-for="resource in sortedResources"
                :key="resource.id"
                :to="{ path: `/courses/${node.course_id}`, hash: '#resources' }"
                :label="`${resourceAction(resource)}资源 ${resource.original_filename}`"
              >
                <span class="node-resource-row">
                  <span class="node-resource-icon" :class="`is-${resource.file_type}`"><AppIcon :name="resource.file_type === 'mp4' ? 'play' : resource.file_type === 'link' ? 'arrowUpRight' : 'file'" /></span>
                  <span><strong>{{ resource.original_filename }}</strong><small>{{ resource.file_type.toUpperCase() }} · {{ formatSize(resource.file_size) }}</small></span>
                  <AppIcon name="next" :size="14" />
                </span>
              </AppCardLink>
            </div>
            <EmptyState v-else title="暂无资源" />
          </section>
          <section v-else class="node-panel node-tab-panel">
            <div class="node-panel-heading"><div><span class="section-eyebrow">个人学习</span><h2>学习笔记</h2></div></div>
            <EmptyState title="暂无笔记" description="笔记能力将与学习路径进度关联。" />
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
