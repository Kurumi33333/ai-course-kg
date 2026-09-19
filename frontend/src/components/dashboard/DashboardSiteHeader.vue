<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconSearch, IconX } from '@tabler/icons-vue'
import ThemeToggle from '../theme/ThemeToggle.vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
}>()

const emit = defineEmits<{
  logout: []
}>()

const router = useRouter()
const searchOpen = ref(false)
const searchQuery = ref('')

function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    if (!props.hideTopSearch) openSearch()
    return
  }
  if (event.key === 'Escape' && searchOpen.value) {
    closeSearch()
  }
}

function focusSearchInput() {
  void nextTick(() => document.querySelector<HTMLInputElement>('[data-top-search-input]')?.focus())
}

function openSearch() {
  if (props.hideTopSearch) {
    void router.push({ path: '/search', query: { focus: '1' } })
    return
  }
  searchOpen.value = true
  focusSearchInput()
}

function closeSearch() {
  searchOpen.value = false
  searchQuery.value = ''
}

function submitSearch() {
  const keyword = searchQuery.value.trim()
  if (!keyword) return
  closeSearch()
  void router.push({ path: '/search', query: { q: keyword, focus: '1' } })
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
        aria-label="打开或收起导航"
      />
      <div
        v-if="!props.dashboardRoute"
        class="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm font-medium text-muted-foreground"
      >
        <span class="hover:text-foreground transition-colors truncate">控制台</span>
        <span class="text-muted-foreground/60">/</span>
        <span
          class="workspace-chrome-title text-foreground truncate"
        >
          {{ props.pageTitle }}
        </span>
      </div>
    </div>
    <div class="dashboard-header-actions workspace-chrome-actions flex items-center gap-1.5 sm:gap-2">
      <Button
        v-if="!props.hideTopSearch && !searchOpen"
        variant="outline"
        size="sm"
        class="dashboard-header-search justify-start rounded-(--kg-apple-radius-pill)"
        aria-label="打开搜索输入框"
        @click="openSearch"
      >
        <IconSearch
          class="shrink-0 size-3.5"
          data-icon="inline-start"
        />
        <span class="hidden sm:inline truncate min-w-0 flex-1 text-left text-xs">搜索课程、知识点或资源...</span>
        <kbd class="ml-auto hidden shrink-0 rounded border border-border/80 bg-background px-1.5 py-0.5 text-2xs font-mono font-medium text-muted-foreground shadow-2xs sm:inline-flex items-center">Ctrl K</kbd>
      </Button>
      <form
        v-else-if="!props.hideTopSearch"
        class="dashboard-header-search-form page-chrome-search-form relative rounded-(--kg-apple-radius-pill)"
        role="search"
        @submit.prevent="submitSearch"
      >
        <IconSearch
          class="page-chrome-search-icon absolute left-3 size-4 text-muted-foreground pointer-events-none"
          aria-hidden="true"
        />
        <Input
          v-model="searchQuery"
          data-top-search-input
          data-search-field-input
          class="page-chrome-search-input"
          type="search"
          autocomplete="off"
          aria-label="输入搜索内容"
          placeholder="搜索知识点…"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="page-chrome-search-clear"
          aria-label="关闭搜索输入框"
          @click="closeSearch"
        >
          <IconX class="size-3.5" />
        </Button>
      </form>
      <ThemeToggle />
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            
            aria-label="打开个人中心菜单"
          >
            <Avatar class="page-chrome-avatar size-8 rounded-full border border-border bg-muted text-muted-foreground text-xs font-semibold">
              <AvatarFallback class="rounded-full">
                {{ props.initials }}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-56 rounded-(--kg-apple-radius-floating) border border-border bg-popover shadow-md"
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
              class="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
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
