<script setup lang="ts">
import type { ExtractionTask } from '../../types'
import AppButton from '../primitives/AppButton.vue'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{ tasks: ExtractionTask[] }>()
</script>

<template>
  <div class="space-y-3">
    <article v-for="task in tasks" :key="task.id" class="flex items-center justify-between rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-4">
      <div>
        <p class="font-medium">任务 #{{ task.id }}</p>
        <div class="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <StatusBadge :value="task.status" />
          <span>{{ task.mode }}</span>
          <span>节点 {{ task.candidate_node_count }}</span>
          <span>关系 {{ task.candidate_relation_count }}</span>
        </div>
        <p v-if="task.error_message" class="mt-2 text-xs text-red-600">{{ task.error_message }}</p>
      </div>
      <RouterLink v-if="task.status === 'completed'" :to="`/courses/${task.course_id}/review/${task.id}`">
        <AppButton icon="list" size="sm">Review</AppButton>
      </RouterLink>
    </article>
  </div>
</template>
