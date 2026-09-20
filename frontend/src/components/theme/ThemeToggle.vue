<script setup lang="ts">
import {
  IconCheck,
  IconDeviceDesktop,
  IconMoon,
  IconSun,
} from '@tabler/icons-vue'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { useTheme } from '../../composables/useTheme'

const { isDark, mode, setMode } = useTheme()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="dashboard-theme-toggle size-9 rounded-full border border-slate-200/80 bg-white/90 text-slate-700 hover:text-slate-900 hover:bg-white shadow-xs transition-colors cursor-pointer dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-200"
        aria-label="切换界面主题模式"
      >
        <!-- In light mode show Moon, in dark mode show Sun -->
        <IconSun
          v-if="isDark"
          class="size-4.5 transition-transform text-amber-400"
        />
        <IconMoon
          v-else
          class="size-4.5 transition-transform text-slate-700"
        />
        <span class="sr-only">切换界面主题模式</span>
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent
      align="end"
      class="w-36 rounded-(--kg-apple-radius-floating) border border-border bg-popover shadow-md"
    >
      <DropdownMenuItem
        class="flex items-center justify-between text-xs cursor-pointer rounded-[var(--kg-apple-radius-compact)]"
        @click="setMode('light')"
      >
        <div class="flex items-center gap-2">
          <IconSun class="size-3.5 text-muted-foreground" />
          <span>浅色模式</span>
        </div>
        <IconCheck
          v-if="mode === 'light'"
          class="size-3.5 text-primary"
        />
      </DropdownMenuItem>

      <DropdownMenuItem
        class="flex items-center justify-between text-xs cursor-pointer rounded-[var(--kg-apple-radius-compact)]"
        @click="setMode('dark')"
      >
        <div class="flex items-center gap-2">
          <IconMoon class="size-3.5 text-muted-foreground" />
          <span>深色模式</span>
        </div>
        <IconCheck
          v-if="mode === 'dark'"
          class="size-3.5 text-primary"
        />
      </DropdownMenuItem>

      <DropdownMenuItem
        class="flex items-center justify-between text-xs cursor-pointer rounded-[var(--kg-apple-radius-compact)]"
        @click="setMode('auto')"
      >
        <div class="flex items-center gap-2">
          <IconDeviceDesktop class="size-3.5 text-muted-foreground" />
          <span>跟随系统</span>
        </div>
        <IconCheck
          v-if="mode === 'auto'"
          class="size-3.5 text-primary"
        />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
