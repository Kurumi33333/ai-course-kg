<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ThemeToggle from '../theme/ThemeToggle.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import WorkbenchSearchControl from './WorkbenchSearchControl.vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarTrigger } from '@/components/ui/sidebar'

const props = defineProps<{
  pageTitle: string
  pageDescription?: string
  showHeaderTitle?: boolean
  titleCollapsed: boolean
  isScrolled: boolean
  displayName: string
  accountLine: string
  initials: string
  admin: boolean
  hideTopSearch?: boolean
  dashboardRoute?: boolean
  currentCourseId?: number
}>()

const emit = defineEmits<{
  logout: []
}>()

const searchOpen = ref(false)

function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    if (!props.hideTopSearch) {
      event.preventDefault()
      openSearch()
    }
    return
  }
  if (event.key === 'Escape' && searchOpen.value) {
    closeSearch()
  }
}

function openSearch() {
  searchOpen.value = true
}

function closeSearch() {
  searchOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <component
    :is="props.dashboardRoute ? 'div' : 'header'"
    class="workspace-chrome"
    data-page-chrome
    :data-scrolled="props.isScrolled"
    :data-title-collapsed="props.titleCollapsed"
    :data-search-open="searchOpen"
  >
    <div
      class="workspace-chrome-leading flex items-center gap-2.5 min-w-0"
      :class="{ 'dashboard-home-leading': props.dashboardRoute }"
    >
      <SidebarTrigger
        class="md:hidden"
        aria-label="打开或收起导航"
      />
      <div
        v-if="!props.dashboardRoute"
        class="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm font-medium text-muted-foreground"
      >
        <span class="truncate">控制台</span>
        <span class="text-muted-foreground/60">/</span>
        <span
          class="workspace-chrome-title text-foreground truncate"
        >
          {{ props.pageTitle }}
        </span>
      </div>
    </div>
    <div class="workspace-chrome-actions">
      <WorkbenchSearchControl
        v-if="!props.hideTopSearch"
        :open="searchOpen"
        :current-course-id="props.currentCourseId"
        @open="openSearch"
        @close="closeSearch"
      />
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            class="workbench-account-trigger cursor-pointer"
            aria-label="打开个人中心菜单"
          >
            <Avatar class="page-chrome-avatar">
              <AvatarFallback class="workbench-avatar-fallback">
                {{ props.initials }}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="workbench-menu w-56"
          align="end"
        >
          <DropdownMenuLabel class="p-0 font-normal">
            <div class="flex flex-col gap-1 px-3 py-2 text-left">
              <span class="truncate font-semibold text-sm text-foreground">{{ props.displayName }}</span>
              <span class="truncate text-xs text-muted-foreground">{{ props.accountLine }}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              as-child
              class="cursor-pointer"
            >
              <RouterLink to="/profile">
                账号设置
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="props.admin"
              as-child
              class="cursor-pointer"
            >
              <RouterLink to="/users">
                用户管理
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              class="cursor-pointer"
              @select="emit('logout')"
            >
              退出登录
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </component>
</template>
