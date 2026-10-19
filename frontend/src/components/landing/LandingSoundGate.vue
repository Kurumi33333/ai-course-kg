<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppBrandMark from '@/components/primitives/AppBrandMark.vue'
import { Button } from '@/components/ui/button'
import { setSoundEnabled } from '@/lib/sound'
import { PRODUCT_BRAND } from '@/lib/brand'

/*
 * 进入页面前的入口：浏览器要等一次点击才允许出声，而首屏的动画一开始就带着声音。
 * 所以先停在这里问一句，选完才挂载页面、开始首屏序列 —— 这次点击本身就是解锁音频的手势。
 */
const emit = defineEmits<{ enter: [] }>()
const primary = ref<InstanceType<typeof Button> | null>(null)

function enter(withSound: boolean) {
  setSoundEnabled(withSound)
  emit('enter')
}

onMounted(() => {
  ;(primary.value?.$el as HTMLElement | undefined)?.focus()
})
</script>

<template>
  <div
    class="landing-gate"
    role="dialog"
    aria-modal="true"
    aria-label="进入页面"
  >
    <div class="landing-gate-box">
      <p class="landing-gate-brand">
        <AppBrandMark class="landing-brand-mark" />
        <span>{{ PRODUCT_BRAND.name }}</span>
      </p>
      <h1 class="landing-gate-title">
        开启页面音效？
      </h1>
      <p class="landing-gate-note">
        翻页、划线、落章，都有纸上的声音。戴上耳机更好，随时可以在右上角关掉。
      </p>
      <div class="landing-gate-actions">
        <Button
          ref="primary"
          size="lg"
          class="landing-gate-cta cursor-pointer"
          @click="enter(true)"
        >
          开启并进入
        </Button>
        <Button
          size="lg"
          variant="ghost"
          class="landing-gate-ghost cursor-pointer"
          @click="enter(false)"
        >
          静音进入
        </Button>
      </div>
    </div>
  </div>
</template>
