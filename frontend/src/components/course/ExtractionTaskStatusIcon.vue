<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  Check,
  Clock,
  X,
} from '@/components/icons/lucide-motion-adapter'
import { Spinner } from '@/components/ui/spinner'
import type { ExtractionTaskStatus } from '../../types'
import { isExtractionTaskRunning } from '../../domain/extractionTaskModel'

const props = withDefaults(defineProps<{
  status: ExtractionTaskStatus
  animated?: boolean
}>(), {
  animated: false,
})

const iconByStatus = {
  pending: Clock,
  completed: Check,
  failed: X,
} satisfies Partial<Record<ExtractionTaskStatus, Component>>

const statusIcon = computed(() => iconByStatus[props.status as keyof typeof iconByStatus])
</script>

<template>
  <Spinner
    v-if="isExtractionTaskRunning(status)"
    class="size-[1em]"
  />
  <component
    :is="statusIcon"
    v-else
    aria-hidden="true"
  />
</template>
