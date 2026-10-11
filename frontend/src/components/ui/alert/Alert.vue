<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import type { AlertVariants } from "./alertVariants"
import { cn } from "@/lib/utils"
import { vSmoothCorner } from "@/directives/smoothCorner"
import { alertVariants } from "./alertVariants"

const props = defineProps<{
  class?: HTMLAttributes["class"]
  variant?: AlertVariants["variant"]
}>()
</script>

<template>
  <div
    v-smooth-corner
    data-slot="alert"
    :class="cn(alertVariants({ variant }), props.class)"
    role="alert"
  >
    <slot />
  </div>
</template>
