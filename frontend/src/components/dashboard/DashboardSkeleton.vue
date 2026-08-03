<template>
  <div
    class="dashboard-skeleton"
    aria-label="加载首页数据"
    aria-live="polite"
    aria-busy="true"
  >
    <span class="sr-only">加载首页数据</span>
    <section class="dashboard-skeleton-metrics">
      <span
        v-for="index in 4"
        :key="index"
        class="dashboard-skeleton-metric"
      />
    </section>
    <section class="dashboard-skeleton-workspace">
      <div class="dashboard-skeleton-courses">
        <span class="dashboard-skeleton-title" />
        <span
          v-for="index in 3"
          :key="index"
          class="dashboard-skeleton-course"
        />
      </div>
      <div class="dashboard-skeleton-nodes">
        <span class="dashboard-skeleton-title" />
        <span
          v-for="index in 6"
          :key="index"
          class="dashboard-skeleton-node"
        />
      </div>
    </section>
  </div>
</template>
