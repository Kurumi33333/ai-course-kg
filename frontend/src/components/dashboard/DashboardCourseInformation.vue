<script setup lang="ts">
import { computed } from 'vue'
import { IconBook2, IconClock } from '@tabler/icons-vue'
import type { Course } from '../../types'

const props = defineProps<{
  course: Course
}>()

const courseInformation = computed(() => [
  {
    label: '课程代码',
    value: props.course.code || null,
    datetime: null,
    icon: IconBook2,
  },
  {
    label: '创建时间',
    value: formatCourseDate(props.course.created_at, false),
    datetime: props.course.created_at || null,
    icon: IconClock,
  },
  {
    label: '最后更新',
    value: formatCourseDate(props.course.updated_at, true),
    datetime: props.course.updated_at || null,
    icon: IconClock,
  },
].filter((item) => item.value))

function formatCourseDate(value?: string, includeTime = false) {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' as const } : {}),
  }).format(date)
}
</script>

<template>
  <section
    v-if="courseInformation.length"
    class="dashboard-course-information"
    aria-labelledby="dashboard-course-information-title"
  >
    <h3
      id="dashboard-course-information-title"
      class="dashboard-section-title"
    >
      课程信息
    </h3>
    <dl>
      <div
        v-for="item in courseInformation"
        :key="item.label"
      >
        <component
          :is="item.icon"
          aria-hidden="true"
        />
        <dt>{{ item.label }}</dt>
        <dd>
          <time
            v-if="item.datetime"
            :datetime="item.datetime"
          >{{ item.value }}</time>
          <span v-else>{{ item.value }}</span>
        </dd>
      </div>
    </dl>
  </section>
</template>
