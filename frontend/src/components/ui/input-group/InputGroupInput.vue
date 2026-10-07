<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()
</script>

<template>
  <Input
    data-slot="input-group-control"
    :class="cn(
      'h-full flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0',
      props.class,
    )"
  />
</template>

<style scoped>
[data-slot="input-group-control"]:is(:autofill, :-webkit-autofill) {
  -webkit-text-fill-color: var(--foreground);
  caret-color: var(--foreground);
  box-shadow: inset 0 0 0 1000px var(--background);
}
</style>
