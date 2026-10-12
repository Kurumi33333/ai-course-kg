<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  Check,
  Clock,
  LoaderCircle,
  X,
} from '@/components/icons/lucide-motion-adapter'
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
  running: LoaderCircle,
  completed: Check,
  failed: X,
} satisfies Record<ExtractionTaskStatus, Component>

const statusIcon = computed(() => iconByStatus[props.status])
</script>

<template>
  <component
    :is="statusIcon"
    :class="{ 'animate-spin': animated && isExtractionTaskRunning(status) }"
    aria-hidden="true"
  />
</template>
