<script setup lang="ts">
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
</script>

<template>
  <AppMaterialCard
    class="dashboard-content-note"
    content-class="dashboard-content-note__content"
    paper-tone="task"
    paper-in-dark
  >
    <aside aria-labelledby="dashboard-note-title">
      <h3 id="dashboard-note-title">
        慢慢整理，渐渐清晰
      </h3>
      <p>让每一份资料留下线索，让每一个概念找到联系。</p>
      <p>把零散的知识，连成清晰的脉络。</p>
    </aside>
  </AppMaterialCard>
</template>
