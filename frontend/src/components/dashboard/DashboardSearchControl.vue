<script setup lang="ts">
import { IconSearch, IconX } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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
    <button
      v-if="!props.open"
      type="button"
      class="dashboard-header-search dashboard-search-trigger-button w-full h-full inline-flex items-center rounded-full cursor-pointer text-left transition-all duration-150"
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
    </button>

    <!-- Normal rounded capsule form (open state) -->
    <form
      v-else
      class="dashboard-search-form page-chrome-search-form relative w-full h-full inline-flex items-center rounded-full"
      role="search"
      @submit.prevent="emit('submit')"
    >
      <IconSearch
        class="dashboard-search-form-icon absolute pointer-events-none"
        aria-hidden="true"
      />
      <Input
        id="dashboard-search-input"
        :model-value="props.query"
        data-top-search-input
        data-search-field-input
        class="dashboard-search-input"
        type="search"
        autocomplete="off"
        aria-label="输入搜索内容"
        placeholder="搜索知识点…"
        @update:model-value="updateQuery"
      />
      <span class="dashboard-search-action-slot dashboard-search-action-slot-clear shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="dashboard-search-clear page-chrome-search-clear rounded-full"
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
  flex: 0 0 auto;
  color: var(--dashboard-home-foreground, var(--foreground));
}

/* Capsule trigger button */
.dashboard-search-trigger-button {
  padding: 0 var(--dashboard-search-padding);
  border: 1px solid rgba(226, 232, 240, 0.9);
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.92);
  color: #0f172a;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
  outline: none;
  gap: var(--dashboard-search-icon-gap);
}

html.dark .dashboard-search-trigger-button {
  border: 1px solid rgb(151 184 222 / 20%);
  background: rgb(23 42 66 / 68%);
  color: #edf5ff;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 4%);
}

.dashboard-search-trigger-button:hover {
  border-color: rgba(203, 213, 225, 0.95);
  background: #ffffff;
}

html.dark .dashboard-search-trigger-button:hover {
  border-color: rgb(151 184 222 / 38%);
  background: rgb(28 50 77 / 82%);
}

.dashboard-search-trigger-button:focus-visible {
  border-color: var(--dashboard-home-accent, #4b9bff);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dashboard-home-accent, #4b9bff) 24%, transparent);
}

.dashboard-search-trigger-icon,
.dashboard-search-form-icon {
  width: var(--dashboard-search-icon-size);
  height: var(--dashboard-search-icon-size);
  color: #94a3b8;
}

html.dark .dashboard-search-trigger-icon,
html.dark .dashboard-search-form-icon {
  color: #b8c8dd;
}

.dashboard-search-trigger-label {
  color: #64748b;
  font-size: var(--dashboard-home-search-text-size, 13px);
  font-weight: 400;
  line-height: var(--dashboard-home-search-text-leading, 1.3333);
}

html.dark .dashboard-search-trigger-label {
  color: #a5b6cc;
}

.dashboard-search-shortcut {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 20px;
  padding: 0 6px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f1f5f9;
  color: #64748b;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px !important;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  text-transform: none !important;
}

html.dark .dashboard-search-shortcut {
  border: 1px solid rgb(151 184 222 / 18%);
  background: rgb(4 14 25 / 24%);
  color: #9db1cb;
}

/* Capsule form when open */
.dashboard-search-form {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  padding: 0 var(--dashboard-search-padding);
  border: 1px solid var(--dashboard-home-accent, #4b9bff);
  border-radius: 9999px;
  background: rgb(28 50 77 / 90%);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dashboard-home-accent, #4b9bff) 24%, transparent);
}

.dashboard-search-action-slot {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  min-width: max-content;
  height: 100%;
  flex: 0 0 auto;
}

.dashboard-search-form-icon {
  left: var(--dashboard-search-padding);
}

.dashboard-search-input,
.dashboard-search-input[data-slot='input'] {
  min-width: 0;
  height: 100%;
  flex: 1;
  padding: 0;
  padding-inline-start: calc(var(--dashboard-search-icon-size) + var(--dashboard-search-icon-gap));
  padding-inline-end: 0;
  border: 0;
  border-radius: 0;
  outline: 0;
  background: transparent;
  box-shadow: none;
  color: #edf5ff;
  font-size: 14px;
  line-height: 1.3333;
}

.dashboard-search-input:focus,
.dashboard-search-input:focus-visible {
  border: 0;
  outline: 0;
  box-shadow: none;
}

.dashboard-search-input::placeholder {
  color: #8fa5c1;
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
  color: #9db1cb;
  box-shadow: none;
  justify-content: center;
}

.dashboard-search-clear:hover,
.dashboard-search-clear:focus-visible {
  background: rgb(131 166 207 / 16%);
  color: #ffffff;
}

@media (max-width: 767px) {
  .dashboard-search-control:not([data-open='true']) {
    width: var(--dashboard-search-height);
  }

  .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-button {
    justify-content: center;
    padding-inline: 0;
  }

  .dashboard-search-control:not([data-open='true']) .dashboard-search-trigger-label,
  .dashboard-search-control:not([data-open='true']) .dashboard-search-shortcut {
    display: none;
  }

  .dashboard-search-control[data-open='true'] {
    width: var(--page-chrome-search-expanded-width-mobile, min(13rem, calc(100vw - 6rem)));
  }
}
</style>
