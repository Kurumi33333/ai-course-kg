<script setup lang="ts">
import { computed, type Component } from 'vue'
import { RouterLink } from 'vue-router'
import { IconChevronRight, IconFileText } from '@tabler/icons-vue'
import type { Course, Resource } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'
import { uiConfig } from '../../design/tokens'

const props = withDefaults(defineProps<{
  course?: Course | null
  resources?: Resource[]
}>(), {
  course: null,
  resources: () => [],
})
const { bindScope, hoverArrow } = useDashboardMotion()

interface ContentItem {
  id: string | number
  title: string
  meta: string
  route: string
  icon: Component
}

const recentResources = computed<ContentItem[]>(() => props.resources
  .slice(0, uiConfig.dashboardActivityLimit)
  .map((resource) => ({
    id: resource.id,
    title: resource.original_filename,
    meta: `${resource.file_type.toUpperCase()} · 上传 ${formatUploadDate(resource.created_at)}`,
    route: props.course?.id ? `/courses/${props.course.id}/resources` : '/courses',
    icon: IconFileText,
  })))

function formatUploadDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '日期未知'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  }).format(date)
}

</script>

<template>
  <section
    :ref="bindScope"
    class="dashboard-bottom-section dashboard-content-section"
    aria-label="课程内容"
  >
    <div class="dashboard-library-grid">
      <section
        class="dashboard-library-panel"
        aria-labelledby="dashboard-resources-title"
      >
        <header class="dashboard-library-panel__header">
          <h3 id="dashboard-resources-title">
            最近资料
          </h3>
          <RouterLink
            class="dashboard-library-more"
            :to="course?.id ? `/courses/${course.id}/resources` : '/courses'"
            @pointerenter="hoverArrow($event, true)"
            @pointerleave="hoverArrow($event, false)"
          >
            查看全部
            <IconChevronRight data-motion-arrow />
          </RouterLink>
        </header>

        <div
          v-if="recentResources.length"
          class="dashboard-library-list"
        >
          <RouterLink
            v-for="item in recentResources"
            :key="item.id"
            class="dashboard-library-row"
            :to="item.route"
            @pointerenter="hoverArrow($event, true)"
            @pointerleave="hoverArrow($event, false)"
          >
            <span
              class="dashboard-library-row__icon"
              aria-hidden="true"
            >
              <component :is="item.icon" />
            </span>
            <span class="dashboard-library-row__copy">
              <span class="dashboard-library-row__title">{{ item.title }}</span>
              <span class="dashboard-library-row__meta">{{ item.meta }}</span>
            </span>
            <IconChevronRight
              class="dashboard-library-row__arrow"
              data-motion-arrow
            />
          </RouterLink>
        </div>
        <p
          v-else
          class="dashboard-library-empty"
          role="status"
        >
          {{ course?.resource_count ? '资料列表暂时未能读取。' : '上传第一份资料后，课程内容会显示在这里。' }}
        </p>
      </section>
    </div>
  </section>
</template>
