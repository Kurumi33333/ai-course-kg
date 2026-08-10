<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconBell, IconSearch } from '@tabler/icons-vue'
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
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import GlobalCommandSearch from '../layout/GlobalCommandSearch.vue'

const props = defineProps<{
  courseId?: number
  displayName: string
  accountLine: string
  initials: string
  admin: boolean
}>()

const emit = defineEmits<{
  logout: []
}>()

const router = useRouter()
const commandOpen = ref(false)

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
  <header class="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
    <div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
      <SidebarTrigger class="-ml-1" />
      <Separator
        orientation="vertical"
        class="mx-2 data-[orientation=vertical]:h-4"
      />
      <h1 class="text-base font-medium">
        概览
      </h1>
      <div class="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          class="h-8 w-8 p-0 text-muted-foreground sm:w-44 sm:justify-start sm:px-3"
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
          aria-label="通知"
        >
          <IconBell />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="ghost"
              size="icon"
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
    </div>
  </header>
  <GlobalCommandSearch
    :open="commandOpen"
    :course-id="props.courseId"
    @update:open="commandOpen = $event"
    @navigate="navigate"
  />
</template>
