<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { courseApi, graphApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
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
      <PageContainer>
        <div class="node-breadcrumb">知识图谱 <AppIcon name="next" :size="13" /> 知识点详情</div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载知识点" />
        <EmptyState v-else-if="!node" title="知识点不存在" description="当前节点不存在，或还没有进入正式知识图谱。" />
        <template v-else>
          <header class="node-detail-hero">
            <span class="node-hero-icon"><AppIcon name="relation" :size="37" /></span>
            <div class="node-hero-copy">
              <div><h1>{{ node.name }}</h1><StatusBadge :value="course?.name || node.type" tone="info" /></div>
              <p>{{ node.description || '暂无描述' }}</p>
            </div>
            <div class="node-hero-actions">
              <RouterLink :to="`/learning-path/${node.id}`"><AppButton icon="add">加入学习路径</AppButton></RouterLink>
              <AppButton icon="bookmark" size="icon" variant="secondary" label="收藏知识点" />
            </div>
          </header>

          <div class="node-tabs"><AppTab v-for="tab in tabs" :key="tab" :active="activeTab === tab" @click="activeTab = tab">{{ tab }}</AppTab></div>

          <section v-if="activeTab === '概览'" class="node-overview-grid">
            <div class="node-left-stack">
              <article class="section-card node-card">
                <h2>基本信息</h2>
                <dl class="node-info-list">
                  <dt>类型</dt><dd>{{ node.type }}</dd><dt>难度</dt><dd>中等</dd><dt>热度</dt><dd><span class="node-heat">●</span> {{ heat }}</dd>
                  <dt>创建时间</dt><dd>{{ formattedCreated }}</dd><dt>更新时间</dt><dd>{{ formattedUpdated }}</dd><dt>所属课程</dt><dd class="node-link-value">{{ course?.name || `课程 #${node.course_id}` }}</dd>
                  <dt>知识域</dt><dd><StatusBadge :value="node.chapter || '课程知识'" tone="success" /></dd><dt>相关教师</dt><dd>李老师</dd><dt>创建方式</dt><dd>{{ node.created_by_ai ? 'AI 抽取并审核' : '人工创建' }}</dd><dt>知识点 ID</dt><dd>KN-{{ String(node.id).padStart(6, '0') }}</dd>
                </dl>
              </article>
              <article class="section-card node-card"><h2>知识点描述</h2><p class="node-description">{{ node.description || '暂无描述' }}</p><ul v-if="node.keywords?.length" class="node-keyword-list"><li v-for="keyword in node.keywords" :key="keyword">{{ keyword }}</li></ul></article>
              <article class="section-card node-card"><h2>学习建议</h2><div class="node-suggestion-grid"><div><AppIcon name="target" /><span><strong>建议先学习前置知识</strong><small>{{ prerequisiteItems.slice(0, 2).map((item) => item.name).join('、') || '先完成课程基础内容' }}</small></span></div><div><AppIcon name="book" /><span><strong>配合资源学习</strong><small>推荐阅读讲义与证据文本</small></span></div><div><AppIcon name="stats" /><span><strong>完成练习巩固</strong><small>通过关联知识加强理解</small></span></div></div></article>
            </div>

            <div class="node-right-stack">
              <article class="section-card node-card node-relations-card">
                <div class="node-card-heading"><h2>知识点关系</h2><span><i class="blue-dot" />前置知识 <i class="green-dot" />后续知识</span></div>
                <div class="node-relation-section"><h3>前置知识（{{ prerequisiteItems.length }}）</h3><div class="node-relation-grid"><RouterLink v-for="item in prerequisiteItems" :key="item.id" :to="`/nodes/${item.id}`" class="node-relation-chip prerequisite"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small></RouterLink><span v-if="!prerequisiteItems.length" class="node-muted">暂无前置知识</span></div></div>
                <div class="node-relation-section successor"><h3>后续知识（{{ successorItems.length }}）</h3><div class="node-relation-grid"><RouterLink v-for="item in successorItems" :key="item.id" :to="`/nodes/${item.id}`" class="node-relation-chip successor"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small></RouterLink><span v-if="!successorItems.length" class="node-muted">暂无后续知识</span></div></div>
              </article>
              <article class="section-card node-card">
                <div class="node-card-heading"><h2>相关资源（{{ resources.length }}）</h2><RouterLink :to="`/courses/${node.course_id}`">查看更多 <AppIcon name="next" :size="13" /></RouterLink></div>
                <div class="node-resource-list"><div v-for="resource in sortedResources.slice(0, 4)" :key="resource.id" class="node-resource-row"><span class="node-resource-icon" :class="`is-${resource.file_type}`"><AppIcon :name="resource.file_type === 'mp4' ? 'play' : resource.file_type === 'link' ? 'arrowUpRight' : 'file'" /></span><span><strong>{{ resource.original_filename }}</strong><small>李老师　 {{ resource.created_at.slice(0, 10) }}　 {{ formatSize(resource.file_size) }}</small></span><RouterLink :to="`/courses/${node.course_id}`"><AppButton size="sm" variant="primary-outline">{{ resourceAction(resource) }}</AppButton></RouterLink></div><EmptyState v-if="!resources.length" title="暂无相关资源" /></div>
              </article>
            </div>
          </section>

          <section v-else-if="activeTab === '关系'" class="section-card node-tab-panel"><h2>全部知识关系</h2><div class="node-relation-grid"><RouterLink v-for="item in allRelations" :key="item.id" :to="`/nodes/${item.id}`" class="node-relation-chip prerequisite"><strong>{{ item.name }}</strong><small>{{ item.chapter || item.type }}</small></RouterLink></div><EmptyState v-if="!allRelations.length" title="暂无关系" /></section>
          <section v-else-if="activeTab === '资源'" class="section-card node-tab-panel"><h2>相关课程资源</h2><div class="node-resource-list"><div v-for="resource in sortedResources" :key="resource.id" class="node-resource-row"><span class="node-resource-icon"><AppIcon name="file" /></span><span><strong>{{ resource.original_filename }}</strong><small>{{ resource.file_type.toUpperCase() }} · {{ formatSize(resource.file_size) }}</small></span></div></div><EmptyState v-if="!resources.length" title="暂无资源" /></section>
          <section v-else class="section-card node-tab-panel"><h2>学习笔记</h2><EmptyState title="暂无笔记" description="笔记能力将与学习路径进度关联。" /></section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
