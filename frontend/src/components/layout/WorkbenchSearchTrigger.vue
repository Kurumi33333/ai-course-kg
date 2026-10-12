<script setup lang="ts">
import { Search } from '@/components/icons/lucide-motion-adapter'
import { Button } from '@/components/ui/button'
import RotatingText from '@/components/motion/RotatingText.vue'

const searchPrompts = ['知识点…', '相关章节…', '关键词…'] as const

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  open: []
}>()
</script>

<template>
  <div class="dashboard-search-control relative inline-flex min-w-0 select-none">
    <Button
      type="button"
      variant="ghost"
      :motion-feedback="false"
      class="dashboard-search-surface dashboard-search-trigger-button cursor-pointer text-left active:bg-transparent"
      aria-label="搜索当前课程知识点"
      aria-haspopup="dialog"
      :aria-expanded="props.open"
      @click="emit('open')"
    >
      <Search
        class="dashboard-search-trigger-icon shrink-0"
        aria-hidden="true"
      />
      <span class="dashboard-search-trigger-label min-w-0 flex-1 truncate">
        <span class="dashboard-search-trigger-label-prefix">搜索</span>
        <RotatingText
          :texts="searchPrompts"
          :active="!props.open"
          class="dashboard-search-trigger-rotating"
        />
      </span>
      <span
        class="dashboard-search-action-slot shrink-0"
        aria-hidden="true"
      >
        <kbd class="dashboard-search-shortcut">Ctrl K</kbd>
      </span>
    </Button>
  </div>
</template>

<style>
.dashboard-search-control {
  --dashboard-search-width: var(--workbench-header-search-width);
  --dashboard-search-height: var(--workbench-header-control-size);
  --dashboard-search-padding: var(--workbench-header-search-padding);
  --dashboard-search-icon-size: var(--page-chrome-search-icon-size);
  --dashboard-search-icon-gap: 10px;
  width: var(--dashboard-search-width);
  max-width: 100%;
  height: var(--dashboard-search-height);
  min-height: var(--dashboard-search-height);
  flex: 0 1 var(--dashboard-search-width);
  color: var(--workbench-header-foreground);
}

.dashboard-search-surface {
  box-sizing: border-box;
  display: inline-flex;
  width: 100%;
  height: 100%;
  min-width: 0;
  align-items: center;
  gap: var(--dashboard-search-icon-gap);
  padding: 0 var(--dashboard-search-padding);
  border: 1px solid var(--workbench-header-border);
  border-radius: var(--kg-apple-radius-pill);
  background: var(--workbench-header-surface);
  color: var(--workbench-header-foreground);
  -webkit-backdrop-filter: blur(var(--workbench-header-blur));
  backdrop-filter: blur(var(--workbench-header-blur));
  box-shadow: var(--swiss-shadow-xs);
}

.dashboard-search-trigger-button {
  justify-content: flex-start;
  outline: none;
}

.dashboard-search-trigger-button:focus-visible {
  border-color: var(--workbench-header-accent);
  outline: 2px solid color-mix(in srgb, var(--workbench-header-accent) 55%, transparent);
  outline-offset: 2px;
}

.dashboard-search-trigger-icon {
  display: block;
  flex: 0 0 var(--dashboard-search-icon-size);
  width: var(--dashboard-search-icon-size);
  height: var(--dashboard-search-icon-size);
  pointer-events: none;
  color: var(--workbench-header-muted);
}

.dashboard-search-trigger-label {
  display: flex;
  align-items: center;
  gap: 0.24em;
  color: var(--workbench-header-muted);
  font-family: inherit;
  font-size: var(--type-body-sm);
  font-weight: var(--swiss-weight-normal, 400);
  line-height: 1.3333;
  letter-spacing: normal;
}

.dashboard-search-trigger-label-prefix {
  flex: 0 0 auto;
}

.dashboard-search-trigger-rotating {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--workbench-header-accent);
  font-weight: var(--swiss-weight-medium, 500);
}

.dashboard-search-action-slot {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: max-content;
  height: 100%;
  flex: 0 0 auto;
}

.dashboard-search-shortcut {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 6px;
  border: 1px solid var(--workbench-header-border);
  border-radius: var(--kg-apple-radius-compact);
  background: var(--workbench-header-surface-hover);
  color: var(--workbench-header-muted);
  font-family: var(--swiss-font-text);
  font-size: var(--type-overline);
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  text-transform: none;
}

@media (--kg-viewport-mobile) {
  .dashboard-search-control {
    width: var(--workbench-header-control-size);
    flex-basis: var(--workbench-header-control-size);
  }

  .dashboard-search-surface {
    justify-content: center;
    padding-inline: 0;
  }

  .dashboard-search-trigger-label,
  .dashboard-search-shortcut {
    display: none;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .dashboard-search-surface {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
