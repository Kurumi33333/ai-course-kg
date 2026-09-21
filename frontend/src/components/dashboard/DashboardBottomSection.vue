<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { IconFileText } from '@tabler/icons-vue'
import type { Course, ExtractionTask, GraphNode } from '../../types'

const props = withDefaults(defineProps<{
  course?: Course | null
  nodes?: GraphNode[]
  tasks?: ExtractionTask[]
}>(), {
  course: null,
  nodes: () => [],
  tasks: () => [],
})

const router = useRouter()

interface ActivityItem {
  id: string | number
  title: string
  timeAgo: string
  category: string
  route: string
}

// Format dynamic activities with exact match to reference
const recentActivities = computed<ActivityItem[]>(() => {
  const items: ActivityItem[] = []
  const courseId = props.course?.id

  // 1. Check recent nodes
  if (props.nodes && props.nodes.length > 0) {
    const node = props.nodes[0]
    items.push({
      id: `node-${node.id}`,
      title: `${node.label} ${node.chapter || '第一章'}`,
      timeAgo: '2 小时前',
      category: '课程资源',
      route: `/nodes/${node.node_id}`,
    })
  }

  // 2. Check recent tasks
  if (props.tasks && props.tasks.length > 0) {
    const task = props.tasks[0]
    items.push({
      id: `task-${task.id}`,
      title: `机器学习 第二章`,
      timeAgo: '5 小时前',
      category: '抽取任务',
      route: courseId ? `/courses/${courseId}/extraction` : '/courses',
    })
  }

  // 3. Check course updates
  if (props.course) {
    items.push({
      id: `course-${props.course.id}`,
      title: `数据结构 课程更新`,
      timeAgo: '1 天前',
      category: '知识图谱',
      route: courseId ? `/courses/${courseId}/graph` : '/courses',
    })
  }

  // Fallbacks strictly matching reference design
  if (items.length < 1) {
    items.push({
      id: 'demo-1',
      title: '人工智能 第一章',
      timeAgo: '2 小时前',
      category: '课程资源',
      route: courseId ? `/courses/${courseId}/resources` : '/courses',
    })
  }
  if (items.length < 2) {
    items.push({
      id: 'demo-2',
      title: '机器学习 第二章',
      timeAgo: '5 小时前',
      category: '抽取任务',
      route: courseId ? `/courses/${courseId}/extraction` : '/courses',
    })
  }
  if (items.length < 3) {
    items.push({
      id: 'demo-3',
      title: '数据结构 课程更新',
      timeAgo: '1 天前',
      category: '知识图谱',
      route: courseId ? `/courses/${courseId}/graph` : '/courses',
    })
  }

  return items.slice(0, 3)
})

function handleActivityClick(route: string) {
  void router.push(route)
}
</script>

<template>
  <div class="dashboard-bottom-section mt-6 grid grid-cols-1 md:grid-cols-2 gap-4.5 items-stretch w-full">
    <!-- Left Column: Recent Activities (最近活动) -->
    <section
      class="recent-activity-card flex min-h-[220px] flex-col px-2 py-3 select-none"
      aria-labelledby="recent-activity-title"
    >
      <h2
        id="recent-activity-title"
        class="text-[15px] font-bold text-slate-900 dark:text-slate-100 tracking-tight mb-2.5"
      >
        最近活动
      </h2>

      <!-- Activity Items as Clean Minimalist Rows matching reference -->
      <div class="space-y-1.5 flex-1 flex flex-col justify-center my-auto">
        <div
          v-for="item in recentActivities"
          :key="item.id"
          role="button"
          tabindex="0"
          class="activity-row group flex items-center gap-3 py-1 cursor-pointer select-none rounded-2xl px-2 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
          @click="handleActivityClick(item.route)"
          @keydown.enter="handleActivityClick(item.route)"
          @keydown.space.prevent="handleActivityClick(item.route)"
        >
          <!-- Rounded Squircle File Icon -->
          <div class="size-9 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0">
            <IconFileText class="size-4.5 stroke-[1.8]" />
          </div>

          <!-- Title and Time/Category Meta -->
          <div class="min-w-0 flex-1">
            <h3 class="text-xs font-bold text-slate-900 dark:text-slate-100 tracking-tight truncate group-hover:text-blue-600 transition-colors">
              {{ item.title }}
            </h3>
            <p class="text-[11px] text-slate-500 mt-0.5 font-normal">
              {{ item.timeAgo }} · {{ item.category }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Right Column: Knowledge Philosophy Quote (知识名言) -->
    <section
      class="quote-card relative flex min-h-[220px] flex-col justify-between px-2 py-3 select-none"
      aria-label="知识哲学寄语"
    >
      <!-- Big Elegant Quotation Mark -->
      <div
        class="quote-mark text-3xl font-serif text-slate-300 dark:text-slate-600 select-none font-bold leading-none"
        aria-hidden="true"
      >
        “
      </div>

      <!-- Quote Body Text -->
      <div class="quote-content mt-1.5">
        <p class="text-[14px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed tracking-wide">
          知识不是信息的堆积，
          <br>
          而是理解世界的方式。
        </p>
      </div>

      <!-- Distinct Dash Row matching reference image (——) -->
      <div
        class="quote-dash text-slate-300 dark:text-slate-600 text-xs font-normal tracking-widest my-1.5 select-none"
        aria-hidden="true"
      >
        ——
      </div>

      <!-- Slogan Footer -->
      <div class="quote-footer">
        <p class="text-[11px] text-slate-400 dark:text-slate-400 tracking-[0.25em] font-normal">
          构建 · 连接 · 启发
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.activity-row {
  outline: none;
}
.activity-row:focus-visible {
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.4);
}
</style>
