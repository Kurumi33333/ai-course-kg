<script setup lang="ts">
defineProps<{
  total: number
  adminCount: number
  activeCount: number
}>()
</script>

<template>
  <dl
    class="users-summary-strip"
    aria-label="账号统计"
  >
    <div class="users-summary-item">
      <dt>全部账号</dt>
      <dd>{{ total }}</dd>
    </div>

    <div class="users-summary-item">
      <dt>本页管理员</dt>
      <dd>{{ adminCount }}</dd>
    </div>

    <div class="users-summary-item">
      <dt>本页启用</dt>
      <dd>{{ activeCount }}</dd>
    </div>
  </dl>
</template>
