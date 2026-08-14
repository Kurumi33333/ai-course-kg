<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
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
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{
  pageTitle: string
  contextLabel?: string
  hideTopSearch?: boolean
  displayName: string
  accountLine: string
  initials: string
}>()

const emit = defineEmits<{
  logout: []
}>()

const router = useRouter()
const searchShortcut = ref('Ctrl K')

function openSearch() {
  void router.push({ path: '/search', query: { focus: '1' } })
}

function onKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    openSearch()
  }
}

onMounted(() => {
  if (/Mac|iPhone|iPad/.test(navigator.platform)) searchShortcut.value = '⌘ K'
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <header class="site-header">
    <div class="site-header-leading">
      <SidebarTrigger
        class="site-header-trigger"
        aria-label="打开或收起导航"
      />
      <Separator
        orientation="vertical"
        class="site-header-separator"
      />
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem class="hidden md:block">
            <BreadcrumbLink
              as-child
              class="site-header-context"
            >
              <RouterLink to="/dashboard">
                {{ props.contextLabel || '知识工作台' }}
              </RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator class="hidden md:block" />
          <BreadcrumbItem>
            <BreadcrumbPage>{{ props.pageTitle }}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>

    <div class="site-header-actions">
      <Button
        v-if="!props.hideTopSearch"
        class="top-search overflow-hidden min-w-0"
        variant="ghost"
        size="sm"
        aria-label="打开智能搜索"
        @click="openSearch"
      >
        <AppIcon
          name="search"
          class="shrink-0"
          data-icon="inline-start"
        />
        <span class="top-search-label truncate min-w-0 flex-1 text-left">搜索课程、知识点、资源、路径</span>
        <kbd class="shrink-0 ml-auto">{{ searchShortcut }}</kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="通知"
      >
        <AppIcon name="bell" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            aria-label="打开个人中心菜单"
          >
            <Avatar class="size-8">
              <AvatarFallback>{{ props.initials }}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          class="w-56"
        >
          <DropdownMenuLabel>
            <div class="flex flex-col gap-1">
              <span>{{ props.displayName }}</span>
              <span class="text-muted-foreground text-xs font-normal">{{ props.accountLine }}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem as-child>
              <RouterLink to="/profile">
                账号设置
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
