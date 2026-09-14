import type { MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTheme } from './useTheme'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'

export interface WorkbenchCommand {
  id: string
  label: string
  group: string
  keywords: string
  shortcut?: string
  run: () => void
}

export function useWorkbenchCommands(courseIdSource?: MaybeRefOrGetter<number | undefined>) {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const courseStore = useCourseStore()
  const { toggle } = useTheme()

  const currentCourseId = computed(() => {
    const explicitId = toValue(courseIdSource)
    return explicitId || Number(route.params.courseId) || courseStore.currentCourse?.id || courseStore.featuredCourse?.id
  })

  function navigate(path: string) {
    void router.push(path)
  }

  const commands = computed<WorkbenchCommand[]>(() => {
    const items: WorkbenchCommand[] = [
      { id: 'dashboard', label: '打开工作台', group: '页面跳转', keywords: '概览 dashboard 工作台', run: () => navigate('/dashboard') },
      { id: 'courses', label: '打开课程管理', group: '页面跳转', keywords: '课程 管理 courses', run: () => navigate('/courses') },
      { id: 'learning-path', label: '打开学习路径', group: '页面跳转', keywords: '学习 路径 path', run: () => navigate('/learning-path') },
      { id: 'search', label: '打开智能搜索', group: '页面跳转', keywords: '搜索 search', shortcut: '⌘ K', run: () => navigate('/search?focus=1') },
      { id: 'theme', label: '切换主题模式', group: '系统', keywords: '主题 深色 浅色 dark light theme', run: toggle },
    ]

    const id = currentCourseId.value
    if (id) {
      items.splice(2, 0,
        { id: 'course-resources', label: '当前课程 · 资源', group: '当前课程', keywords: '资源 文件 上传 resources', run: () => navigate(`/courses/${id}/resources`) },
        { id: 'course-extraction', label: '当前课程 · 抽取任务', group: '当前课程', keywords: '抽取 任务 extraction', run: () => navigate(`/courses/${id}/extraction`) },
        { id: 'course-graph', label: '当前课程 · 知识图谱', group: '当前课程', keywords: '图谱 graph 知识点', run: () => navigate(`/courses/${id}/graph`) },
      )
      if (auth.isAdmin) {
        items.splice(5, 0, {
          id: 'course-review',
          label: '当前课程 · 审核中心',
          group: '当前课程',
          keywords: '审核 review 候选 人工确认',
          run: () => navigate(`/courses/${id}/review`),
        })
      }
    }

    if (auth.isAdmin) {
      items.splice(items.length - 1, 0, {
        id: 'users',
        label: '打开用户管理',
        group: '系统',
        keywords: '用户 管理 users admin',
        run: () => navigate('/users'),
      })
    }

    return items
  })

  return { commands, currentCourseId }
}
