<script setup lang="ts">
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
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
import { useKnowledgeSearch } from '../composables/useKnowledgeSearch'

const {
  activeType,
  applySuggestion,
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
  searchSuggestions,
  selectedCourseId,
  showGraph,
  typeTabs,
  visibleResults,
} = useKnowledgeSearch()
</script>

<template>
  <AppLayout hide-top-search>
    <MotionPage>
      <PageContainer class="search-page-container">
        <header class="search-page-hero">
          <div class="search-page-heading">
            <span class="search-eyebrow"><AppIcon
              name="sparkles"
              :size="15"
            />知识发现</span>
            <h1>智能搜索</h1>
            <p>从课程正式知识图谱中定位知识点，并查看它在知识网络中的上下文。</p>
          </div>
          <label
            v-if="currentCourse"
            class="search-course-context"
          >
            <span><AppIcon
              name="course"
              :size="18"
            /></span>
            <div>
              <small>搜索范围</small>
              <select
                v-model.number="selectedCourseId"
                aria-label="搜索课程范围"
                @change="changeCourseScope"
              >
                <option
                  v-for="courseItem in courseStore.courses"
                  :key="courseItem.id"
                  :value="courseItem.id"
                >{{ courseItem.name }}</option>
              </select>
            </div>
            <AppIcon
              name="chevronDown"
              :size="14"
            />
          </label>
        </header>

        <form
          class="search-command"
          role="search"
          @submit.prevent="search"
        >
          <AppIcon
            name="search"
            :size="22"
          />
          <input
            v-model="query"
            aria-label="搜索内容"
            placeholder="输入知识点名称、章节或关键词"
          >
          <AppButton
            type="submit"
            :loading="loading"
          >
            搜索
          </AppButton>
        </form>

        <ErrorState
          v-if="error"
          class="mt-5"
          :message="error"
        />
        <LoadingState
          v-if="loading"
          label="正在检索知识图谱"
        />
        <EmptyState
          v-else-if="!currentCourse"
          class="search-empty-state"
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
          title="没有匹配的知识点"
          description="尝试缩短关键词、搜索章节名称，或切换课程范围。"
        />
        <section
          v-else-if="!searched"
          class="search-start-state"
        >
          <span class="search-start-icon"><AppIcon
            name="search"
            :size="24"
          /></span>
          <h2>搜索课程知识</h2>
          <p>输入知识点、章节或关键词。结果会先以列表呈现，需要时再展开关系图谱。</p>
          <div
            class="search-suggestions"
            aria-label="搜索建议"
          >
            <span>可以试试</span>
            <AppButton
              v-for="suggestion in searchSuggestions"
              :key="suggestion"
              size="sm"
              variant="secondary"
              @click="applySuggestion(suggestion)"
            >
              {{ suggestion }}
            </AppButton>
          </div>
        </section>

        <template v-else-if="searched">
          <nav
            class="search-tabs"
            role="tablist"
            aria-label="搜索结果类型"
          >
            <AppTab
              v-for="item in typeTabs"
              :key="item.label"
              :active="activeType === item.label"
              @click="activeType = item.label"
            >
              {{ item.label }}（{{ item.count }}）
            </AppTab>
          </nav>

          <div class="search-list-first">
            <section class="search-results-panel">
              <div class="search-panel-header">
                <div><span class="section-eyebrow">检索结果</span><h2>{{ query.trim() }}</h2></div>
                <div class="search-panel-actions">
                  <small>{{ visibleResults.length }} 个知识点</small>
                  <AppButton
                    v-if="miniGraph.nodes.length"
                    icon="graph"
                    size="sm"
                    variant="secondary"
                    :pressed="showGraph"
                    @click="showGraph = !showGraph"
                  >
                    {{ showGraph ? '收起关系图' : '查看关系图' }}
                  </AppButton>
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
                        <small>{{ item.chapter || currentCourse.name }}</small>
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
              v-if="showGraph"
              class="search-graph-panel"
            >
              <div class="search-panel-header">
                <div><span class="section-eyebrow">关系上下文</span><h2>图谱预览</h2></div>
                <small>{{ miniGraph.nodes.length }} 个相关节点</small>
              </div>
              <KnowledgeGraph
                v-if="miniGraph.nodes.length"
                :nodes="miniGraph.nodes"
                :edges="miniGraph.edges"
                :highlighted-node-ids="visibleResults.map((item) => item.node_id)"
                layout-mode="preset"
                appearance="soft"
                class="search-mini-graph"
                @node-click="openNode"
              />
              <EmptyState
                v-else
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
