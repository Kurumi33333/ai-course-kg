<script setup lang="ts">
const props = defineProps<{ value: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'muted' }>()

function resolvedTone() {
  if (props.tone) return props.tone
  if (['accepted', 'completed', 'admin'].includes(props.value)) return 'success'
  if (['pending'].includes(props.value)) return 'warning'
  if (['failed', 'rejected'].includes(props.value)) return 'danger'
  if (['running', 'edited'].includes(props.value)) return 'info'
  return 'muted'
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium"
    :class="[
      resolvedTone() === 'success' && 'bg-green-50 text-green-700',
      resolvedTone() === 'warning' && 'bg-orange-50 text-orange-700',
      resolvedTone() === 'danger' && 'bg-red-50 text-red-700',
      resolvedTone() === 'info' && 'bg-blue-50 text-blue-700',
      resolvedTone() === 'muted' && 'bg-slate-100 text-slate-600',
    ]"
  >
    {{ value }}
  </span>
</template>
