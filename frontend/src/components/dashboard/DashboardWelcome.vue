<script setup lang="ts">
import { computed } from 'vue'

defineProps<{ username: string }>()

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return '上午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})
</script>

<template>
  <header class="dashboard-welcome">
    <div class="dashboard-welcome-main">
      <p class="dashboard-welcome-greeting">
        {{ greeting }}，<span>{{ username }}</span>
      </p>
      <h1>欢迎回到知识建构工作台</h1>
      <p class="dashboard-welcome-description">
        管理课程资源，构建知识图谱，探索课程的知识结构。
      </p>
    </div>
  </header>
</template>
