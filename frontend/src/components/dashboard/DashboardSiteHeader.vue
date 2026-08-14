<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconBell, IconSearch, IconX } from '@tabler/icons-vue'
import { motion } from 'motion-v'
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
import { useReducedMotion } from '../../composables/useReducedMotion'
import { pageChromeDesign } from '../../design/tokens'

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
}>()

const emit = defineEmits<{
  logout: []
}>()

const router = useRouter()
const searchOpen = ref(false)
const searchQuery = ref('')
const reducedMotion = useReducedMotion()
const titleTransition = computed(() => ({
  type: 'tween' as const,
  duration: pageChromeDesign.titleTransitionMs / 1000,
  ease: pageChromeDesign.easing,
}))
const titleAnimation = computed(() => ({
  opacity: props.titleCollapsed ? 1 : 0,
  y: props.titleCollapsed || reducedMotion.value ? 0 : pageChromeDesign.titleOffsetPx,
}))

function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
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
  <header
    class="site-header page-chrome apple-page-chrome"
    data-page-chrome
    :data-scrolled="props.isScrolled"
    :data-title-collapsed="props.titleCollapsed"
    :data-search-open="searchOpen"
  >
    <div class="page-chrome-leading">
      <SidebarTrigger
        class="page-chrome-trigger"
        aria-label="打开或收起导航"
      />
      <span
        v-if="props.showHeaderTitle"
        class="page-chrome-title page-chrome-title-inline"
        aria-hidden="true"
      >
        {{ props.pageTitle }}
      </span>
      <span
        v-if="props.showHeaderTitle && props.pageDescription"
        class="page-chrome-context"
      >
        {{ props.pageDescription }}
      </span>
    </div>
    <div
      v-if="!props.showHeaderTitle"
      class="page-chrome-title-wrap"
    >
      <motion.span
        class="page-chrome-title"
        aria-hidden="true"
        :initial="false"
        :animate="titleAnimation"
        :transition="titleTransition"
      >
        {{ props.pageTitle }}
      </motion.span>
    </div>
    <div class="page-chrome-actions">
      <Button
        v-if="!props.hideTopSearch && !searchOpen"
        variant="ghost"
        size="sm"
        class="page-chrome-search overflow-hidden min-w-0"
        aria-label="打开搜索输入框"
        @click="openSearch"
      >
        <IconSearch
          class="shrink-0"
          data-icon="inline-start"
        />
        <span class="hidden sm:inline truncate min-w-0 flex-1 text-left">搜索知识点、关系、资源...</span>
        <kbd class="ml-auto hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-normal sm:inline-flex items-center">Ctrl K</kbd>
      </Button>
      <form
        v-else-if="!props.hideTopSearch"
        class="page-chrome-search-form"
        role="search"
        @submit.prevent="submitSearch"
      >
        <IconSearch
          class="page-chrome-search-icon"
          aria-hidden="true"
        />
        <Input
          v-model="searchQuery"
          data-top-search-input
          class="page-chrome-search-input"
          type="search"
          autocomplete="off"
          aria-label="输入搜索内容"
          placeholder="搜索知识点、关系、资源..."
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="page-chrome-search-clear"
          aria-label="关闭搜索输入框"
          @click="closeSearch"
        >
          <IconX />
        </Button>
      </form>
      <Button
        variant="ghost"
        size="icon"
        class="page-chrome-action"
        aria-label="通知"
      >
        <IconBell />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            class="page-chrome-action"
            aria-label="打开个人中心菜单"
          >
            <Avatar class="page-chrome-avatar size-10 rounded-full grayscale">
              <AvatarFallback class="rounded-full">
                {{ props.initials }}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-56 rounded-lg"
          align="end"
        >
          <DropdownMenuLabel class="p-0 font-normal">
            <div class="flex flex-col gap-1 px-2 py-1.5 text-left text-sm">
              <span class="truncate font-medium">{{ props.displayName }}</span>
              <span class="truncate text-xs text-muted-foreground">{{ props.accountLine }}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem as-child>
              <RouterLink to="/profile">
                账号设置
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem
              v-if="props.admin"
              as-child
            >
              <RouterLink to="/users">
                用户管理
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem @select="emit('logout')">
              退出登录
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </header>
</template>
