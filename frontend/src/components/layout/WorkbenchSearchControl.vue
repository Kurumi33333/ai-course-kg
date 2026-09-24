<script setup lang="ts">
import { IconSearch, IconX } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import SearchField from '../search/SearchField.vue'

const props = defineProps<{
  open: boolean
  query: string
}>()

const emit = defineEmits<{
  open: []
  close: []
  submit: []
  'update:query': [value: string]
}>()

function updateQuery(value: string | number) {
  emit('update:query', String(value))
}
</script>

<template>
  <div
    class="dashboard-search-control relative inline-flex min-w-0 select-none"
    :data-open="props.open ? 'true' : 'false'"
  >
    <!-- Normal rounded capsule trigger button (closed state) -->
    <Button
      v-if="!props.open"
      type="button"
      variant="ghost"
      class="dashboard-search-trigger-button dashboard-search-surface cursor-pointer text-left"
      aria-label="打开搜索输入框"
      :aria-expanded="false"
      aria-controls="dashboard-search-input"
      @click="emit('open')"
    >
      <IconSearch
        class="dashboard-search-trigger-icon shrink-0"
        aria-hidden="true"
      />
      <span class="dashboard-search-trigger-label min-w-0 flex-1 truncate">
        搜索课程、知识点或资源...
      </span>
      <span
        class="dashboard-search-action-slot shrink-0"
        aria-hidden="true"
      >
        <kbd class="dashboard-search-shortcut">Ctrl K</kbd>
      </span>
    </Button>

    <!-- Normal rounded capsule form (open state) -->
    <form
      v-else
      class="dashboard-search-form dashboard-search-surface"
      role="search"
      @submit.prevent="emit('submit')"
    >
      <SearchField
        input-id="dashboard-search-input"
        :model-value="props.query"
        input-marker="data-top-search-input"
        input-class="dashboard-search-input"
        class="dashboard-search-field h-full min-w-0 flex-1"
        embedded
        :clearable="false"
        aria-label="输入搜索内容"
        placeholder="搜索知识点…"
        @update:model-value="updateQuery"
      />
      <span
        v-if="!props.query"
        class="dashboard-search-trigger-label dashboard-search-active-placeholder truncate"
        aria-hidden="true"
      >
        搜索知识点…
      </span>
      <span class="dashboard-search-action-slot dashboard-search-action-slot-clear shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="dashboard-search-clear rounded-full"
          aria-label="关闭搜索输入框"
          @click="emit('close')"
        >
          <IconX
            class="size-3.5"
            aria-hidden="true"
          />
        </Button>
      </span>
    </form>
  </div>
</template>

<style>
.dashboard-search-control {
  --dashboard-search-width: var(--dashboard-home-search-width, var(--page-chrome-search-width, 389px));
  --dashboard-search-height: var(--dashboard-home-search-height, var(--dashboard-home-header-control-size, var(--page-chrome-control-size, 40px)));
  --dashboard-search-padding: var(--dashboard-home-search-padding, var(--page-chrome-search-padding, 16px));
  --dashboard-search-icon-size: var(--dashboard-home-search-icon-size, var(--page-chrome-search-icon-size, 18px));
  --dashboard-search-icon-gap: var(--dashboard-home-search-icon-gap, 10px);
  width: var(--dashboard-search-width);
  max-width: 100%;
  height: var(--dashboard-search-height);
  min-height: var(--dashboard-search-height);
  flex: 0 1 var(--dashboard-search-width);
  color: var(--dashboard-home-foreground, var(--foreground));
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
  border: 1px solid var(--dashboard-home-border-soft, var(--border));
  border-radius: var(--kg-apple-radius-pill);
  background: var(--dashboard-home-surface, var(--card));
  color: var(--dashboard-home-foreground, var(--foreground));
  -webkit-backdrop-filter: blur(var(--dashboard-glass-blur, 0px));
  backdrop-filter: blur(var(--dashboard-glass-blur, 0px));
  box-shadow: none;
  transition: background-color var(--swiss-duration-fast) var(--swiss-easing-default),
    border-color var(--swiss-duration-fast) var(--swiss-easing-default),
    color var(--swiss-duration-fast) var(--swiss-easing-default);
}

.dashboard-search-trigger-button {
  justify-content: flex-start;
  outline: none;
}

.dashboard-search-trigger-button:active {
  background: var(--dashboard-home-surface-soft, var(--muted));
  transition-duration: 0ms;
}

.dashboard-search-form {
  position: relative;
  overflow: hidden;
}

.dashboard-search-trigger-button:focus-visible {
  border-color: var(--dashboard-home-accent, var(--ring));
  outline: 2px solid color-mix(in srgb, var(--dashboard-home-accent, var(--ring)) 55%, transparent);
  outline-offset: 2px;
}

.dashboard-search-form:focus-within {
  border-color: var(--dashboard-home-accent, var(--ring));
}

.dashboard-search-trigger-icon {
  position: absolute;
  inset-inline-start: var(--dashboard-search-padding);
  inset-block-start: 50%;
  width: var(--dashboard-search-icon-size);
  height: var(--dashboard-search-icon-size);
  transform: translateY(-50%);
  pointer-events: none;
  color: var(--dashboard-home-muted, var(--muted-foreground));
}

.dashboard-search-field [data-slot='input-group-addon'][data-align='inline-start'] {
  padding-inline-start: 0;
}

.dashboard-search-field [data-slot='input-group-addon'] svg {
  width: var(--dashboard-search-icon-size);
  height: var(--dashboard-search-icon-size);
  color: var(--dashboard-home-muted, var(--muted-foreground));
}

.dashboard-search-trigger-label,
.dashboard-search-input,
.dashboard-search-input[data-slot='input'] {
  font-family: inherit;
  font-size: var(--dashboard-home-search-text-size, 14px);
  font-weight: var(--swiss-weight-normal, 400);
  line-height: var(--dashboard-home-search-text-leading, 1.3333);
  letter-spacing: normal;
}

.dashboard-search-trigger-label:not(.dashboard-search-active-placeholder) {
  padding-inline-start: calc(var(--dashboard-search-icon-size) + var(--dashboard-search-icon-gap));
  color: var(--dashboard-home-muted, var(--muted-foreground));
}

.dashboard-search-shortcut {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 6px;
  border: 1px solid var(--dashboard-home-border, var(--border));
  border-radius: 6px;
  background: var(--dashboard-home-surface-soft, var(--muted));
  color: var(--dashboard-home-muted, var(--muted-foreground));
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  text-transform: none;
}

.dashboard-search-action-slot {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: max-content;
  height: 100%;
  flex: 0 0 auto;
}

.dashboard-search-input,
.dashboard-search-input[data-slot='input'] {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  z-index: 1;
  min-width: 0;
  box-sizing: border-box;
  height: 100%;
  flex: 1;
  margin: 0;
  padding: 0;
  padding-inline-start: var(--dashboard-search-icon-gap);
  padding-inline-end: 0;
  border: 0;
  border-radius: 0;
  outline: 0;
  background: transparent;
  box-shadow: none;
  color: var(--dashboard-home-foreground, var(--foreground));
}

.dashboard-search-input:focus,
.dashboard-search-input:focus-visible {
  border: 0;
  outline: 0;
  box-shadow: none;
}

.dashboard-search-input::placeholder {
  opacity: 0;
}

.dashboard-search-active-placeholder {
  position: absolute;
  z-index: 0;
  inset-inline-start: calc(var(--dashboard-search-padding) + var(--dashboard-search-icon-size) + var(--dashboard-search-icon-gap));
  inset-inline-end: calc(var(--dashboard-search-padding) + var(--page-chrome-control-size, 32px) + var(--workspace-control-gap, 8px));
  inset-block-start: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  padding: 0;
  color: var(--dashboard-home-muted, var(--muted-foreground));
}

.dashboard-search-input::-webkit-search-cancel-button {
  appearance: none;
  -webkit-appearance: none;
}

.dashboard-search-clear {
  width: 26px;
  min-width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: var(--dashboard-home-muted, var(--muted-foreground));
  box-shadow: none;
  justify-content: center;
}

.dashboard-search-clear:focus-visible {
  background: var(--dashboard-home-surface-soft, var(--muted));
  color: var(--dashboard-home-foreground, var(--foreground));
}

@media (min-width: 768px) and (max-width: 1199px) {
  .app-shell[data-dashboard-route='true'] .dashboard-search-control[data-open='true'] {
    width: var(--page-chrome-search-expanded-width-mobile, min(13rem, calc(100vw - 6rem)));
    flex-basis: var(--page-chrome-search-expanded-width-mobile, min(13rem, calc(100vw - 6rem)));
  }
}

@media (max-width: 1199px) {
  .app-shell[data-dashboard-route='true'] .dashboard-search-control:not([data-open='true']) {
    width: var(--dashboard-home-search-compact-size, 44px);
    flex-basis: var(--dashboard-home-search-compact-size, 44px);
  }

  .app-shell[data-dashboard-route='true'] .dashboard-search-control:not([data-open='true']) .dashboard-search-surface {
    justify-content: center;
    padding-inline: 0;
  }

  .app-shell[data-dashboard-route='true'] .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-icon {
    inset-inline-start: 50%;
    transform: translate(-50%, -50%);
  }

  .app-shell[data-dashboard-route='true'] .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-label,
  .app-shell[data-dashboard-route='true'] .dashboard-search-control:not([data-open='true']) .dashboard-search-shortcut {
    display: none;
  }

  .app-shell[data-dashboard-route='true'] .dashboard-search-control[data-open='true'] {
    width: var(--page-chrome-search-expanded-width-mobile, min(13rem, calc(100vw - 6rem)));
    flex-basis: var(--page-chrome-search-expanded-width-mobile, min(13rem, calc(100vw - 6rem)));
  }
}

@media (max-width: 767px) {
  .app-shell .dashboard-search-control:not([data-open='true']) {
    width: var(--dashboard-home-search-compact-size-mobile, 40px);
    flex-basis: var(--dashboard-home-search-compact-size-mobile, 40px);
  }

  .app-shell .dashboard-search-control:not([data-open='true']) .dashboard-search-surface {
    justify-content: center;
    padding-inline: 0;
  }

  .app-shell .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-icon {
    inset-inline-start: 50%;
    transform: translate(-50%, -50%);
  }

  .app-shell .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-label,
  .app-shell .dashboard-search-control:not([data-open='true']) .dashboard-search-shortcut {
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
