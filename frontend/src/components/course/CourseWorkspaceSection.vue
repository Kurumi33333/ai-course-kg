<script setup lang="ts">
import { Button } from '../ui/button'
import AppIcon from '../primitives/AppIcon.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  kind: 'resource' | 'extraction'
  title: string
  description?: string
  summaryLabel: string
  metrics: { value: number | string; label: string }[]
  paginationLabel: string
  page: number
  pageCount: number
  total: number
  loading: boolean
}>()

defineEmits<{ 'change-page': [page: number] }>()
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-stack course-workspace-section"
  >
    <header :class="`course-${kind}-header`">
      <div :class="`course-${kind}-heading`">
        <div :class="`course-${kind}-heading__title`">
          <span
            class="course-detail-section-icon"
            aria-hidden="true"
          >
            <AppIcon
              :name="kind"
              :size="20"
            />
          </span>
          <h2>{{ title }}</h2>
        </div>
        <p v-if="description">
          {{ description }}
        </p>
      </div>
      <div
        :class="`course-${kind}-summary`"
        :aria-label="summaryLabel"
      >
        <span
          v-for="metric in metrics"
          :key="metric.label"
        >
          <strong>{{ metric.value }}</strong>
          <small>{{ metric.label }}</small>
        </span>
      </div>
    </header>
    <slot />
    <nav
      v-if="pageCount > 1"
      class="course-workspace-pagination"
      :aria-label="`${paginationLabel}分页`"
    >
      <span>第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
      <div>
        <Button
          size="sm"
          variant="outline"
          :aria-label="`${paginationLabel}上一页`"
          :disabled="loading || page <= 1"
          @click="$emit('change-page', page - 1)"
        >
          上一页
        </Button>
        <Button
          size="sm"
          variant="outline"
          :aria-label="`${paginationLabel}下一页`"
          :disabled="loading || page >= pageCount"
          @click="$emit('change-page', page + 1)"
        >
          下一页
        </Button>
      </div>
    </nav>
  </section>
</template>
