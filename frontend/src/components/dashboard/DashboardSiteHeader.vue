<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconBell, IconSearch } from '@tabler/icons-vue'
import { motion } from 'motion-v'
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
import { useReducedMotion } from '../../composables/useReducedMotion'
import { pageChromeDesign } from '../../design/tokens'
import GlobalCommandSearch from '../layout/GlobalCommandSearch.vue'
import TopEdgeBlur from '../primitives/TopEdgeBlur.vue'

const props = defineProps<{
  pageTitle: string
  titleCollapsed: boolean
  isScrolled: boolean
  courseId?: number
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
const commandOpen = ref(false)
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
    commandOpen.value = true
  }
}

function navigate(path: string) {
  void router.push(path)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header
    class="site-header page-chrome"
    data-page-chrome
    :data-scrolled="props.isScrolled"
    :data-title-collapsed="props.titleCollapsed"
  >
    <TopEdgeBlur :active="props.isScrolled" />
    <div class="page-chrome-leading">
      <SidebarTrigger
        class="page-chrome-trigger"
        aria-label="打开或收起导航"
      />
    </div>
    <div class="page-chrome-title-wrap">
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
        v-if="!props.hideTopSearch"
        variant="ghost"
        size="sm"
        class="page-chrome-search"
        aria-label="打开全局搜索"
        @click="commandOpen = true"
      >
        <IconSearch data-icon="inline-start" />
        <span class="hidden sm:inline">搜索...</span>
        <kbd class="ml-auto hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-normal sm:inline">Ctrl K</kbd>
      </Button>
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
            <Avatar class="size-8 rounded-lg grayscale">
              <AvatarFallback class="rounded-lg">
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
  <GlobalCommandSearch
    :open="commandOpen"
    :course-id="props.courseId"
    @update:open="commandOpen = $event"
    @navigate="navigate"
  />
</template>
