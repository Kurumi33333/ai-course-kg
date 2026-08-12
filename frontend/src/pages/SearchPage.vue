<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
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
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { useKnowledgeSearch } from '../composables/useKnowledgeSearch'

const route = useRoute()
const searchInput = ref<HTMLInputElement | null>(null)
const {
  activeType,
  applySuggestion,
  changeCourseScope,
  clearRecentSearches,
  courseStore,
  currentCourse,
  error,
  loading,
  miniGraph,
  nodeMap,
  openGraph,
  openNode,
  query,
  recentSearches,
  results,
  searched,
  search,
  searchSuggestions,
  selectedCourseId,
  typeTabs,
  visibleResults,
} = useKnowledgeSearch()

async function focusSearchIfRequested() {
  if (typeof route.query.focus === 'string' && route.query.focus) {
    await nextTick()
    searchInput.value?.focus()
  }
}

onMounted(focusSearchIfRequested)
watch(() => route.query.focus, focusSearchIfRequested)

async function handleCourseScope(value: unknown) {
  selectedCourseId.value = typeof value === 'string' || typeof value === 'number' ? Number(value) || null : null
  await changeCourseScope()
}
</script>

<template>
  <AppLayout :hide-top-search="true">
    <MotionPage>
      <PageContainer class="search-page-container search-page-optimized">
        <PageHeader
          eyebrow="知识发现"
          title="智能搜索"
          description="输入关键词，搜索当前课程的正式知识图谱，查看关联关系与学习资源。"
        />

        <form
          v-smooth-corner
          class="search-command search-command-optimized"
          role="search"
          @submit.prevent="search"
        >
          <div class="search-course-context">
            <span><AppIcon
              name="course"
              :size="18"
            /></span>
            <span>
              <small>当前课程</small>
              <Select
                :model-value="selectedCourseId ? String(selectedCourseId) : undefined"
                @update:model-value="handleCourseScope"
              >
                <SelectTrigger
                  aria-label="切换搜索课程"
                  class="search-course-select"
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
            </span>
          </div>
          <InputGroup class="search-command-input">
            <InputGroupAddon>
              <AppIcon
                name="search"
                :size="22"
              />
            </InputGroupAddon>
            <InputGroupInput
              ref="searchInput"
              v-model="query"
              aria-label="搜索内容"
              placeholder="输入知识点名称、章节或关键词"
            />
            <InputGroupAddon
              align="inline-end"
              class="search-command-action"
            >
              <AppButton
                type="submit"
                icon="search"
                :loading="loading"
              >
                搜索
              </AppButton>
            </InputGroupAddon>
          </InputGroup>
        </form>

        <div
          v-if="recentSearches.length"
          class="search-recent-row"
        >
          <span>最近搜索：</span>
          <AppButton
            v-for="suggestion in searchSuggestions"
            :key="suggestion"
            size="sm"
            variant="secondary"
            @click="applySuggestion(suggestion)"
          >
            {{ suggestion }}
          </AppButton>
          <AppButton
            icon="delete"
            size="sm"
            variant="ghost"
            label="清除最近搜索"
            @click="clearRecentSearches"
          >
            清空记录
          </AppButton>
        </div>

        <ErrorState
          v-if="error"
          class="mt-5"
          :message="error"
          show-retry
          @retry="search"
        />
        <LoadingState
          v-if="loading"
          label="正在检索知识图谱"
        />
        <EmptyState
          v-else-if="!currentCourse"
          class="search-empty-state"
          icon="course"
          title="暂无可搜索课程"
          description="创建课程并写入正式知识图谱后即可搜索。"
        >
          <AppActionLink
            to="/courses"
            label="查看课程"
            icon="course"
          >
            查看课程
          </AppActionLink>
        </EmptyState>
        <EmptyState
          v-else-if="searched && !results.length"
          class="search-empty-state"
          icon="search"
          title="没有匹配的知识点"
          description="尝试缩短关键词、搜索章节名称，或切换当前课程。"
        />
        <section
          v-else-if="!searched"
          v-smooth-corner
          class="search-start-state"
        >
          <span class="search-start-icon"><AppIcon
            name="search"
            :size="24"
          /></span>
          <h2>输入关键词开始搜索</h2>
          <p>先查看当前课程的结果列表，需要时再展开关系图谱。</p>
          <span
            v-if="!recentSearches.length"
            class="search-start-hint"
          >最近搜索会保存在当前浏览器中。</span>
          <div
            v-if="selectedCourseId"
            class="search-start-actions"
          >
            <AppActionLink
              :to="`/courses/${selectedCourseId}/graph`"
              label="浏览当前课程知识图谱"
              icon="graph"
            >
              浏览完整图谱
            </AppActionLink>
          </div>
        </section>

        <template v-else-if="searched">
          <Tabs
            :model-value="activeType"
            class="search-tabs"
            @update:model-value="activeType = String($event)"
          >
            <TabsList aria-label="搜索结果类型">
              <TabsTrigger
                v-for="item in typeTabs"
                :key="item.label"
                :value="item.label"
              >
                {{ item.label }}（{{ item.count }}）
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div class="search-list-first">
            <section
              v-smooth-corner
              class="search-results-panel"
            >
              <div class="search-panel-header">
                <div><h2>{{ query.trim() }}</h2><p>当前课程的正式知识结果</p></div>
                <div class="search-panel-actions">
                  <small>{{ visibleResults.length }} 个知识点</small>
                </div>
              </div>
              <div class="search-result-list">
                <AppCardLink
                  v-for="item in visibleResults"
                  :key="item.node_id"
                  class="search-result-row"
                  :to="`/nodes/${item.node_id}`"
                  :label="`查看知识点：${item.name}`"
                >
                  <article class="search-result-content">
                    <div class="search-result-heading">
                      <div>
                        <small>{{ item.chapter || currentCourse?.name || '课程知识预览' }}</small>
                        <h3>{{ item.name }}</h3>
                      </div>
                      <StatusBadge
                        :value="item.relation_type || item.type"
                        :tone="item.relation_type ? 'success' : 'info'"
                      />
                    </div>
                    <p>{{ nodeMap.get(item.node_id)?.description || '查看该知识点的详细说明、关联关系和学习资源。' }}</p>
                    <span class="search-result-open">打开知识点 <AppIcon
                      name="next"
                      :size="14"
                    /></span>
                  </article>
                </AppCardLink>
              </div>
            </section>

            <aside
              v-smooth-corner
              class="search-graph-panel"
            >
              <div class="search-panel-header">
                <div><h2>图谱预览</h2><p>查看结果之间的关联</p></div>
                <small>{{ miniGraph.nodes.length }} 个相关节点</small>
              </div>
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
              />
              <div class="search-graph-footer">
                <AppButton
                  icon="graph"
                  variant="primary-outline"
                  @click="openGraph"
                >
                  查看完整图谱
                </AppButton>
              </div>
            </aside>
          </div>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
