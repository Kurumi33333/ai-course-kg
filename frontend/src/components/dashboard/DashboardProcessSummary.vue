<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { IconChevronRight } from '@tabler/icons-vue'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'

defineProps<{
  courseId: number
  pending: number
  processing: number
  failed: number
}>()
</script>

<template>
  <AppMaterialCard
    role="region"
    aria-label="课程抽取概况"
    class="task-board-card dashboard-task-summary shrink-0"
    content-class="dashboard-task-summary__content"
  >
    <header class="dashboard-task-summary__header">
      <h2>抽取概况</h2>
      <RouterLink
        class="dashboard-task-summary__link"
        :to="`/courses/${courseId}/extraction`"
      >
        查看任务
        <IconChevronRight aria-hidden="true" />
      </RouterLink>
    </header>

    <div class="dashboard-task-summary__stats">
      <div class="dashboard-task-summary__item">
        <strong>{{ pending }}</strong>
        <span>待审核项</span>
      </div>
      <div class="dashboard-task-summary__item">
        <strong>{{ processing }}</strong>
        <span>进行中</span>
      </div>
      <div class="dashboard-task-summary__item">
        <strong>{{ failed }}</strong>
        <span>失败任务</span>
      </div>
    </div>
  </AppMaterialCard>
</template>
