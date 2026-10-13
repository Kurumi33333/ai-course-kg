<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useSidebar, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  ChevronDown,
  Folder,
  List,
} from '@/components/icons/lucide-motion-adapter'
import { vSmoothCorner } from '@/directives/smoothCorner'
import { courseRoutes, routePaths } from '../../lib/routes'
import CourseCover from '../course/CourseCover.vue'
import type { Course } from '../../types'

const TargetCursor = defineAsyncComponent(() => import('../motion/TargetCursor.vue'))

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
}>()

const router = useRouter()
const { isMobile } = useSidebar()

function selectCourse(courseId: number) {
  void router.push(courseRoutes.detail(courseId))
}
</script>

<template>
  <div class="dashboard-course-switcher mt-2 group-data-[collapsible=icon]:invisible group-data-[collapsible=icon]:pointer-events-none">
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <SidebarMenuButton
              size="default"
              class="dashboard-course-switcher-trigger cursor-pointer"
            >
              <div
                v-smooth-corner
                class="dashboard-course-cover dashboard-course-cover--brand shrink-0"
              >
                <CourseCover
                  v-if="props.currentCourse"
                  :course="props.currentCourse"
                  class="object-cover"
                />
                <Folder
                  v-else
                  class="size-4 text-muted-foreground"
                />
              </div>
              <div class="dashboard-course-switcher-copy grid min-w-0 flex-1 text-left leading-tight">
                <span class="dashboard-course-switcher-name truncate">{{ props.currentCourse?.name || '选择课程空间' }}</span>
                <span class="dashboard-course-switcher-code truncate">{{ props.currentCourse?.code || '点击切换课程' }}</span>
              </div>
              <ChevronDown class="dashboard-course-switcher-chevron ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            class="workbench-menu w-(--reka-dropdown-menu-trigger-width) min-w-56"
            align="start"
            :side="isMobile ? 'bottom' : 'right'"
            :side-offset="4"
          >
            <DropdownMenuLabel class="px-2 py-1 text-xs font-semibold text-muted-foreground">
              所有课程空间 ({{ props.courses.length }})
            </DropdownMenuLabel>
            <DropdownMenuItem
              v-for="course in props.courses"
              :key="course.id"
              class="course-switcher-target gap-2 rounded-(--kg-apple-radius-compact) px-2 py-1.5 cursor-pointer text-xs"
              :class="course.id === props.currentCourse?.id ? 'bg-muted font-medium' : ''"
              @select="selectCourse(course.id)"
            >
              <div class="flex size-5.5 items-center justify-center rounded-(--kg-apple-radius-compact) border border-border/80 bg-background text-muted-foreground shrink-0">
                <Folder class="size-3" />
              </div>
              <div class="min-w-0 flex-1 truncate">
                <span class="font-medium text-foreground">{{ course.name }}</span>
              </div>
              <span class="text-2xs text-muted-foreground border border-border/60 bg-muted px-1.5 py-0.2 rounded-(--kg-apple-radius-compact)">{{ course.code || '课程' }}</span>
            </DropdownMenuItem>
            <Teleport to="body">
              <TargetCursor
                target-selector=".workbench-menu .course-switcher-target"
                :hide-default-cursor="false"
              />
            </Teleport>
            <DropdownMenuSeparator class="my-1" />
            <DropdownMenuItem
              as-child
              class="gap-2 rounded-(--kg-apple-radius-compact) px-2 py-1.5 cursor-pointer text-xs"
            >
              <RouterLink :to="routePaths.courses">
                <div class="flex size-5.5 items-center justify-center rounded-(--kg-apple-radius-compact) border border-border/80 bg-background text-muted-foreground shrink-0">
                  <List class="size-3" />
                </div>
                <span class="font-medium text-foreground">进入课程管理中心</span>
              </RouterLink>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  </div>
</template>
