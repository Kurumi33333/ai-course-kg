<script setup lang="ts">
import { ref } from 'vue'
import LandingSoundGate from '@/components/landing/LandingSoundGate.vue'
import { soundNeedsAsk } from '@/lib/sound'
import LandingStage from './LandingStage.vue'

/* 先问声音再进页面：选择之前不挂载 LandingStage，首屏的序列和音效都不会提前走完。 */
const entered = ref(!soundNeedsAsk())
</script>

<template>
  <LandingStage v-if="entered" />
  <Transition name="landing-gate">
    <LandingSoundGate
      v-if="!entered"
      @enter="entered = true"
    />
  </Transition>
</template>
