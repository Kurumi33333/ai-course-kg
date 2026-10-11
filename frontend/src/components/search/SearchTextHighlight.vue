<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  text: string
  query: string
}>()

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const segments = computed(() => {
  const terms = [...new Set(props.query.trim().split(/\s+/u).filter(Boolean))]
    .sort((left, right) => right.length - left.length)
  if (!terms.length) return [{ text: props.text, matched: false }]

  const matcher = new RegExp(terms.map(escapeRegExp).join('|'), 'giu')
  const result: Array<{ text: string; matched: boolean }> = []
  let cursor = 0

  for (const match of props.text.matchAll(matcher)) {
    const start = match.index ?? cursor
    if (start > cursor) result.push({ text: props.text.slice(cursor, start), matched: false })
    result.push({ text: match[0], matched: true })
    cursor = start + match[0].length
  }

  if (cursor < props.text.length) {
    result.push({ text: props.text.slice(cursor), matched: false })
  }
  return result.length ? result : [{ text: props.text, matched: false }]
})
</script>

<template>
  <template
    v-for="(segment, index) in segments"
    :key="index"
  >
    <mark
      v-if="segment.matched"
      class="search-text-highlight"
    >{{ segment.text }}</mark>
    <template v-else>
      {{ segment.text }}
    </template>
  </template>
</template>
