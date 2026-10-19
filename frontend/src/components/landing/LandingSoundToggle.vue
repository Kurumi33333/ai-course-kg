<script setup lang="ts">
import { computed } from 'vue'
import { Volume2, VolumeOff } from '@/components/icons/lucide-motion-adapter'
import { Button } from '@/components/ui/button'
import { useSound } from '@/composables/useSound'

const { mode, toggle } = useSound()
const label = computed(() => (mode.value === 'on' ? '关闭音效' : '开启音效'))
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    class="landing-sound cursor-pointer"
    :aria-label="label"
    :aria-pressed="mode === 'on'"
    :title="label"
    @click="toggle"
  >
    <Volume2
      v-if="mode === 'on'"
      class="size-4.5"
    />
    <VolumeOff
      v-else
      class="size-4.5"
    />
  </Button>
</template>
