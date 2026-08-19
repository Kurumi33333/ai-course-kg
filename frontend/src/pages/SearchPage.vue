<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  IconArrowRight,
  IconBook,
  IconClock,
  IconGraph,
  IconSearch,
  IconTrash,
} from '@tabler/icons-vue'
import KnowledgeGraph from '../components/graph/KnowledgeGraph.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Spinner } from '../components/ui/spinner'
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
  
    <MotionPage>
      <main class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-16 space-y-6">
        <!-- Page Header -->
        <PageHeader
          eyebrow="知识发现"
          title="智能搜索"
          description="输入关键词，搜索当前课程的正式知识图谱，查看关联关系与学习资源。"
        />

        <!-- Spotlight Command Search Bar -->
        <form
          v-smooth-corner
          class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-2xl border border-border/80 bg-card shadow-xs transition-all focus-within:ring-2 focus-within:ring-ring/20 focus-within:border-foreground/40"
          role="search"
          @submit.prevent="search"
        >
          <!-- Course Selector Badge/Pill -->
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border/60 bg-muted/40 shrink-0 text-xs">
            <IconBook class="size-4 text-muted-foreground shrink-0" />
            <span class="text-muted-foreground font-medium shrink-0">课程:</span>
            <Select
              :model-value="selectedCourseId ? String(selectedCourseId) : undefined"
              @update:model-value="handleCourseScope"
            >
              <SelectTrigger
                aria-label="切换搜索课程"
                class="h-7 border-0 bg-transparent p-0 px-1 text-xs font-semibold shadow-none focus:ring-0 focus-visible:ring-0 text-foreground w-auto max-w-[140px] truncate"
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
          </div>

          <!-- Text Input Field -->
          <div class="relative flex-1 flex items-center min-w-0">
            <IconSearch class="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
            <input
              ref="searchInput"
              v-model="query"
              aria-label="搜索内容"
              placeholder="输入知识点名称、章节或关键词..."
              class="w-full h-10 pl-9 pr-3 text-sm bg-transparent border-0 outline-none text-foreground placeholder:text-muted-foreground/60 focus:ring-0"
            >
          </div>

          <!-- Submit Button -->
          <Button
            type="submit"
            size="default"
            :disabled="loading"
            class="rounded-xl h-9 px-4 gap-1.5 shrink-0 shadow-xs"
          >
            <Spinner
              v-if="loading"
              class="size-4"
            />
            <IconSearch
              v-else
              class="size-4"
            />
            <span>搜索</span>
          </Button>
        </form>

        <!-- Recent Search Tags -->
        <div
          v-if="recentSearches.length"
          class="flex items-center gap-2 flex-wrap text-xs pt-0.5"
        >
          <div class="flex items-center gap-1 text-muted-foreground font-medium">
            <IconClock class="size-3.5" />
            <span>最近搜索：</span>
          </div>

          <button
            v-for="suggestion in searchSuggestions"
            :key="suggestion"
            type="button"
            class="inline-flex items-center px-2.5 py-1 rounded-lg border border-border/60 bg-muted/40 hover:bg-muted text-xs text-foreground transition-colors cursor-pointer"
            @click="applySuggestion(suggestion)"
          >
            {{ suggestion }}
          </button>

          <Button
            variant="ghost"
            size="xs"
            class="text-muted-foreground hover:text-destructive gap-1 ml-auto h-7 px-2"
            aria-label="清除最近搜索"
            @click="clearRecentSearches"
          >
            <IconTrash class="size-3" />
            <span>清空记录</span>
          </Button>
        </div>

        <!-- Error & Loading States -->
        <ErrorState
          v-if="error"
          class="mt-4"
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

        <!-- Initial Discovery Hub (When query is empty) -->
        <section
          v-else-if="!searched"
          v-smooth-corner
          class="flex flex-col items-center justify-center py-20 px-4 text-center rounded-2xl border border-border/80 bg-card shadow-xs space-y-4"
        >
          <div class="flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-muted/40 text-muted-foreground shadow-2xs">
            <IconSearch class="size-7" />
          </div>

          <div class="space-y-1">
            <h2 class="text-base font-bold text-foreground">
              输入关键词开始搜索
            </h2>
            <p class="text-xs text-muted-foreground max-w-sm leading-relaxed">
              输入知识点名称或章节关键词，查看正式图谱节点列表与关联关系。
            </p>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-2 max-w-md pt-1">
            <span class="text-xs text-muted-foreground font-medium mr-1">快捷探索：</span>
            <button
              v-for="keyword in ['神经网络', '梯度下降', '数据结构', '线性表', '知识抽取']"
              :key="keyword"
              type="button"
              class="px-2.5 py-1 text-xs rounded-lg border border-border/70 bg-muted/40 text-foreground hover:bg-muted hover:border-border transition-colors cursor-pointer"
              @click="query = keyword; search()"
            >
              {{ keyword }}
            </button>
          </div>

          <div
            v-if="selectedCourseId"
            class="pt-2"
          >
            <AppActionLink
              :to="`/courses/${selectedCourseId}/graph`"
              label="浏览当前课程知识图谱"
              icon="graph"
              size="default"
            >
              浏览完整图谱
            </AppActionLink>
          </div>
        </section>

        <!-- Search Results View -->
        <template v-else-if="searched">
          <!-- Type Filter Tabs -->
          <Tabs
            :model-value="activeType"
            class="w-full"
            @update:model-value="activeType = String($event)"
          >
            <TabsList
              aria-label="搜索结果类型"
              class="h-9 p-1 bg-muted/60 border border-border/60 rounded-xl"
            >
              <TabsTrigger
                v-for="item in typeTabs"
                :key="item.label"
                :value="item.label"
                class="rounded-lg text-xs font-medium px-3 py-1 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs"
              >
                {{ item.label }}（{{ item.count }}）
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <!-- 2-Column Search Workspace -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Left: Result List (7 cols) -->
            <section
              v-smooth-corner
              class="lg:col-span-7 xl:col-span-7 flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
            >
              <div class="flex items-center justify-between border-b border-border/50 pb-3">
                <div class="space-y-0.5">
                  <h2 class="text-base font-bold tracking-tight text-foreground truncate">
                    “{{ query.trim() }}” 搜索结果
                  </h2>
                  <p class="text-xs text-muted-foreground">
                    当前课程的正式知识点
                  </p>
                </div>
                <span class="text-xs font-mono text-muted-foreground font-medium">
                  {{ visibleResults.length }} 个知识点
                </span>
              </div>

              <!-- List Entries -->
              <div class="space-y-2.5">
                <AppCardLink
                  v-for="item in visibleResults"
                  :key="item.node_id"
                  class="search-result-row group block"
                  :to="`/nodes/${item.node_id}`"
                  :label="`查看知识点：${item.name}`"
                >
                  <article class="flex flex-col rounded-xl border border-border/70 bg-card p-4 shadow-2xs transition-all duration-150 hover:border-border hover:shadow-xs group-hover:bg-muted/20 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <span class="text-[10px] font-mono text-muted-foreground block truncate">
                          {{ item.chapter || currentCourse?.name || '课程知识预览' }}
                        </span>
                        <h3 class="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {{ item.name }}
                        </h3>
                      </div>

                      <StatusBadge
                        :value="item.relation_type || item.type"
                        :tone="item.relation_type ? 'success' : 'info'"
                      />
                    </div>

                    <p class="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {{ nodeMap.get(item.node_id)?.description || '查看该知识点的详细说明、关联关系和学习资源。' }}
                    </p>

                    <div class="flex items-center gap-1 text-[11px] font-medium text-muted-foreground group-hover:text-foreground pt-0.5 transition-colors">
                      <span>打开知识点</span>
                      <IconArrowRight class="size-3" />
                    </div>
                  </article>
                </AppCardLink>
              </div>
            </section>

            <!-- Right: Mini Graph Preview Panel (5 cols) -->
            <aside
              v-smooth-corner
              class="lg:col-span-5 xl:col-span-5 rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
            >
              <div class="flex items-center justify-between border-b border-border/50 pb-3">
                <div class="space-y-0.5">
                  <h2 class="text-base font-bold tracking-tight text-foreground">
                    图谱预览
                  </h2>
                  <p class="text-xs text-muted-foreground">
                    查看结果之间的关系网络
                  </p>
                </div>
                <span class="text-xs font-mono text-muted-foreground font-medium">
                  {{ miniGraph.nodes.length }} 个节点
                </span>
              </div>

              <div class="rounded-xl border border-border/60 overflow-hidden bg-muted/20">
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
                  class="py-12"
                />
              </div>

              <Button
                variant="outline"
                size="default"
                class="w-full rounded-xl gap-1.5 shadow-2xs"
                @click="openGraph"
              >
                <IconGraph class="size-4" />
                <span>查看完整图谱</span>
              </Button>
            </aside>
          </div>
        </template>
      </main>
    </MotionPage>
  
</template>

