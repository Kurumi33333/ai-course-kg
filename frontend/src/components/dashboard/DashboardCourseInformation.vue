<script setup lang="ts">
import { computed } from 'vue'
import { IconBook2, IconClock } from '@/components/icons/lucide-motion-adapter'
import { formatDate } from '../../lib/dateFormat'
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
    value: formatDate(props.course.created_at, 'date'),
    datetime: props.course.created_at || null,
    icon: IconClock,
  },
  {
    label: '最后更新',
    value: formatDate(props.course.updated_at, 'dateTime'),
    datetime: props.course.updated_at || null,
    icon: IconClock,
  },
].filter((item) => item.value))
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
