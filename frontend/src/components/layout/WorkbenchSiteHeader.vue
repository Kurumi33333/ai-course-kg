<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { IconChevronDown, IconLogout, IconSettings, IconUsers } from '@/components/icons/lucide-motion-adapter'
import ThemeToggle from '../theme/ThemeToggle.vue'
import KnowledgeSearchDialog from '../search/KnowledgeSearchDialog.vue'
import WorkbenchSearchTrigger from './WorkbenchSearchTrigger.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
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
import { routePaths } from '@/lib/routes'

const props = defineProps<{
  pageTitle: string
  displayName: string
  accountLine: string
  initials: string
  admin: boolean
  titleCollapsed: boolean
  isScrolled: boolean
  dashboardRoute?: boolean
  currentCourseId?: number
}>()

const emit = defineEmits<{
  logout: []
}>()

const searchOpen = ref(false)

function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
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
    :data-dashboard-home="props.dashboardRoute ? 'true' : undefined"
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
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            class="workbench-account-trigger cursor-pointer"
            :class="{ 'dashboard-home-account-trigger': props.dashboardRoute }"
            aria-label="打开个人中心菜单"
          >
            <Avatar class="page-chrome-avatar">
              <AvatarFallback class="workbench-avatar-fallback">
                {{ props.initials }}
              </AvatarFallback>
            </Avatar>
            <span
              v-if="props.dashboardRoute"
              class="dashboard-home-account-name"
            >{{ props.displayName }}</span>
            <IconChevronDown
              v-if="props.dashboardRoute"
              class="dashboard-home-account-chevron"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          class="workbench-menu w-56"
        >
          <DropdownMenuLabel class="p-0 font-normal">
            <div class="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
              <Avatar class="page-chrome-avatar page-chrome-avatar--menu">
                <AvatarFallback class="workbench-avatar-fallback">
                  {{ props.initials }}
                </AvatarFallback>
              </Avatar>
              <div class="grid min-w-0 flex-1 text-left text-xs leading-tight">
                <span class="truncate font-semibold text-foreground">{{ props.displayName }}</span>
                <span class="truncate text-2xs text-muted-foreground">{{ props.accountLine }}</span>
              </div>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem
              as-child
              class="cursor-pointer text-xs"
            >
              <RouterLink :to="routePaths.profile">
                <IconSettings class="size-3.5" />
                账号设置
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="props.admin"
              as-child
              class="cursor-pointer text-xs"
            >
              <RouterLink :to="routePaths.users">
                <IconUsers class="size-3.5" />
                用户管理
              </RouterLink>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            class="cursor-pointer text-xs text-destructive focus:text-destructive focus:bg-destructive/10"
            @select="emit('logout')"
          >
            <IconLogout class="size-3.5" />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <WorkbenchSearchTrigger
      :open="searchOpen"
      @open="openSearch"
    />
    <KnowledgeSearchDialog
      :open="searchOpen"
      :current-course-id="props.currentCourseId"
      @open="openSearch"
      @close="closeSearch"
    />
  </component>
</template>
