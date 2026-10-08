<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconArrowRight, IconGraph } from '@tabler/icons-vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import PageHeader from '../components/app/PageHeader.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import LoadingState from '../components/primitives/LoadingState.vue'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { useKnowledgeSearch } from '../composables/useKnowledgeSearch'

const KnowledgeGraph = defineAsyncComponent(() => import('../components/graph/KnowledgeGraph.vue'))
const route = useRoute()
const router = useRouter()

function parseCourseId(value: unknown) {
  const candidate = Array.isArray(value) ? value[0] : value
  const courseId = typeof candidate === 'string' || typeof candidate === 'number'
    ? Number(candidate)
    : NaN
  return Number.isSafeInteger(courseId) && courseId > 0 ? courseId : null
}

const {
  activeType,
  changeCourseScope,
  courseStore,
  currentCourse,
  error,
  loading,
  miniGraph,
  nodeMap,
  openGraph,
  openNode,
  query,
  results,
  searched,
  search,
  selectedCourseId,
  typeTabs,
  visibleResults,
} = useKnowledgeSearch({ initialCourseId: parseCourseId(route.query.courseId) })

const pageDescription = computed(() => (
  query.value.trim()
    ? `“${query.value.trim()}”的搜索结果，可按类型筛选并查看知识关系。`
    : '使用页面顶部搜索框检索课程知识点，并在这里查看完整结果。'
))

watch(() => route.query.courseId, (value) => {
  const nextCourseId = parseCourseId(value)
  if (nextCourseId === selectedCourseId.value) return

  selectedCourseId.value = nextCourseId
  const routeQuery = typeof route.query.q === 'string' ? route.query.q.trim() : ''
  if (routeQuery === query.value.trim()) void changeCourseScope()
}, { flush: 'sync' })

async function handleCourseScope(value: unknown) {
  const nextCourseId = parseCourseId(value)
  if (nextCourseId === selectedCourseId.value) return
  selectedCourseId.value = nextCourseId
  await router.replace({
    path: '/search',
    query: {
      ...route.query,
      courseId: nextCourseId ? String(nextCourseId) : undefined,
    },
  })
  await changeCourseScope()
}
</script>

<template>
  <MotionPage>
    <main class="workspace-page search-discovery-page">
      <PageHeader
        class="search-page-header"
        title="搜索结果"
        :description="pageDescription"
      >
        <template #actions>
          <Select
            :model-value="selectedCourseId ? String(selectedCourseId) : undefined"
            @update:model-value="handleCourseScope"
          >
            <SelectTrigger
              aria-label="切换搜索课程"
              class="w-48 max-w-full"
            >
              <SelectValue placeholder="选择课程" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem
                  v-for="courseItem in courseStore.courses"
                  :key="courseItem.id"
                  :value="String(courseItem.id)"
                >
                  {{ courseItem.name }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </template>
      </PageHeader>

      <div
        class="search-discovery-content"
        role="region"
        aria-label="搜索内容"
        tabindex="0"
      >
        <LoadingState
          v-if="loading"
          placement="page"
          label="正在检索知识图谱"
        />

        <ErrorState
          v-else-if="error"
          class="mt-4"
          :message="error"
          show-retry
          @retry="search"
        />

        <EmptyState
          v-else-if="!currentCourse"
          icon="course"
          title="暂无可搜索课程"
          description="创建课程并写入正式知识图谱后即可搜索。"
        >
          <AppActionLink
            to="/courses"
            label="查看课程"
            icon="course"
            size="default"
          >
            查看课程
          </AppActionLink>
        </EmptyState>

        <EmptyState
          v-else-if="searched && !results.length"
          icon="search"
          title="没有匹配的知识点"
          description="尝试缩短关键词、搜索章节名称，或切换当前课程。"
        />

        <EmptyState
          v-else-if="!searched"
          class="search-discovery-empty"
          icon="search"
          title="从顶部搜索开始"
          description="使用页面顶部的全局搜索框输入关键词，完整结果会显示在这里。"
        >
          <AppActionLink
            v-if="selectedCourseId"
            :to="`/courses/${selectedCourseId}/graph`"
            label="浏览当前课程知识图谱"
            icon="graph"
            size="sm"
            variant="outline"
          >
            浏览完整图谱
          </AppActionLink>
        </EmptyState>

        <WorkspaceColumns
          v-else-if="searched"
          class="search-discovery-workspace"
          context-label="搜索结果关系图"
          context-class="search-results-context"
          :has-context="miniGraph.nodes.length > 0"
        >
          <section class="search-discovery-results">
            <div class="search-results-heading">
              <div class="search-results-title">
                <h2>
                  检索结果
                </h2>
                <p>
                  <span class="search-results-query">“{{ query.trim() }}”</span>
                  <span>{{ currentCourse?.name || '当前课程' }}</span>
                </p>
              </div>
              <span class="search-results-count">
                <strong>{{ visibleResults.length }}</strong>
                <span>条匹配</span>
              </span>
            </div>

            <Tabs
              :model-value="activeType"
              class="search-result-filters"
              @update:model-value="activeType = String($event)"
            >
              <TabsList
                class="search-result-filter-list"
                aria-label="搜索结果类型"
              >
                <TabsTrigger
                  v-for="item in typeTabs"
                  :key="item.label"
                  :value="item.label"
                >
                  {{ item.label }}（{{ item.count }}）
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div
              class="search-results-list"
              role="region"
              aria-label="搜索结果列表"
              tabindex="0"
            >
              <AppCardLink
                v-for="item in visibleResults"
                :key="item.node_id"
                class="search-result-row group block"
                :to="`/nodes/${item.node_id}`"
                :label="`查看知识点：${item.name}`"
              >
                <article class="search-result-entry">
                  <div class="search-result-heading">
                    <h3>{{ item.name }}</h3>
                    <StatusBadge
                      :value="item.relation_type || item.type"
                      tone="info"
                    />
                    <IconArrowRight
                      class="size-4"
                      aria-hidden="true"
                    />
                  </div>
                  <small class="search-result-context">
                    {{ item.chapter || currentCourse?.name || '课程知识预览' }}
                  </small>
                  <p class="line-clamp-2">
                    {{ nodeMap.get(item.node_id)?.description || '查看该知识点的详细说明、关联关系和学习资源。' }}
                  </p>
                </article>
              </AppCardLink>
            </div>
          </section>

          <template #context>
            <section
              v-smooth-corner
              class="workspace-section search-discovery-graph"
            >
              <div class="search-graph-heading">
                <div>
                  <h2>
                    图谱预览
                  </h2>
                  <p>
                    查看结果之间的关系网络
                  </p>
                </div>
                <span class="search-graph-count">
                  {{ miniGraph.nodes.length }} 节点 · {{ miniGraph.edges.length }} 关系
                </span>
              </div>

              <div class="search-graph-canvas">
                <KnowledgeGraph
                  v-if="miniGraph.nodes.length"
                  :nodes="miniGraph.nodes"
                  :edges="miniGraph.edges"
                  :highlighted-node-ids="visibleResults.map((item) => item.node_id)"
                  layout-mode="preset"
                  appearance="soft"
                  :accessible-nodes="false"
                  class="search-mini-graph"
                  @node-click="openNode"
                />
                <EmptyState
                  v-else
                  icon="relation"
                  title="暂无关系上下文"
                  class="search-graph-empty"
                />
              </div>

              <Button
                variant="ghost"
                size="sm"
                class="search-graph-action"
                @click="openGraph"
              >
                <IconGraph class="size-4" />
                <span>查看完整图谱</span>
              </Button>
            </section>
          </template>
        </WorkspaceColumns>
      </div>
    </main>
  </MotionPage>
</template>
