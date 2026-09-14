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
        class="dashboard-theme-toggle size-8 rounded-[var(--kg-apple-radius-control)] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        aria-label="切换界面主题模式"
      >
        <!-- Icon based on actual active dark mode -->
        <IconMoon
          v-if="isDark"
          class="size-4 transition-transform"
        />
        <IconSun
          v-else
          class="size-4 transition-transform"
        />
        <span class="sr-only">切换界面主题模式</span>
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent
      align="end"
      class="w-36 rounded-[var(--kg-apple-radius-floating)] border border-border bg-popover shadow-md"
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
