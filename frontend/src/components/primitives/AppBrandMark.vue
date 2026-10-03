<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'
import { PRODUCT_BRAND } from '@/lib/brand'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()

const brandMarkSrc = PRODUCT_BRAND.markSrc
</script>

<template>
  <img
    :src="brandMarkSrc"
    alt=""
    aria-hidden="true"
    :class="cn('block shrink-0', props.class)"
  >
</template>
