<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"

const props = defineProps<{
  class?: HTMLAttributes["class"]
}>()
</script>

<template>
  <div
    v-smooth-corner
    data-slot="card"
    :class="
      cn(
        'bg-card text-card-foreground flex flex-col gap-6 rounded-2xl border border-border py-6 shadow-xs transition-colors duration-150',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
