export const routePaths = {
  root: '/',
  landing: '/landing',
  dashboard: '/dashboard',
  courses: '/courses',
  learningPath: '/learning-path',
  nodes: '/nodes',
  profile: '/profile',
  users: '/users',
  login: '/login',
  register: '/register',
  referenceDashboard: '/__reference/dashboard-01',
  componentStates: '/component-states',
} as const

export const routePresentation = {
  dashboard: { pageTitle: '工作台', navigationLabel: '概览' },
  courses: { pageTitle: '课程管理', navigationLabel: '课程管理' },
  graph: { pageTitle: '知识图谱', navigationLabel: '知识图谱' },
  resources: { pageTitle: '资源与抽取', navigationLabel: '资源与抽取' },
  review: { pageTitle: '审核中心', navigationLabel: '审核中心' },
  courseDetail: { pageTitle: '课程详情' },
  learningPath: { pageTitle: '学习路径', navigationLabel: '学习路径' },
  nodeDetail: { pageTitle: '知识点详情' },
  profile: { pageTitle: '账号设置', navigationLabel: '账号设置' },
  users: { pageTitle: '用户管理', navigationLabel: '用户管理' },
  fallback: { pageTitle: '知识工作台' },
} as const

export const courseRouteSections = {
  resources: 'resources',
  extraction: 'extraction',
  review: 'review',
  graph: 'graph',
} as const

type CourseRouteSection = typeof courseRouteSections[keyof typeof courseRouteSections]
export type CourseRouteKind = CourseRouteSection | 'detail'

const courseDetailPattern = `${routePaths.courses}/:courseId`

export const routePatterns = {
  courseDetail: courseDetailPattern,
  courseResources: `${courseDetailPattern}/${courseRouteSections.resources}`,
  courseExtraction: `${courseDetailPattern}/${courseRouteSections.extraction}`,
  courseReview: `${courseDetailPattern}/${courseRouteSections.review}/:taskId?`,
  courseGraph: `${courseDetailPattern}/${courseRouteSections.graph}`,
  learningPath: `${routePaths.learningPath}/:nodeId?`,
  nodeDetail: `${routePaths.nodes}/:nodeId`,
  notFound: '/:pathMatch(.*)*',
} as const

export function parsePositiveRouteId(value: unknown): number | null {
  const candidate = Array.isArray(value) ? value[0] : value
  if (typeof candidate !== 'string' && typeof candidate !== 'number') return null

  const id = typeof candidate === 'number' ? candidate : Number(candidate)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function getCourseRouteKind(path: string): CourseRouteKind | null {
  const coursePathPrefix = `${routePaths.courses}/`
  if (!path.startsWith(coursePathPrefix)) return null

  const [courseId, section] = path.slice(coursePathPrefix.length).split('/').filter(Boolean)
  if (parsePositiveRouteId(courseId) === null) return null
  if (!section) return 'detail'

  switch (section) {
    case courseRouteSections.resources:
      return courseRouteSections.resources
    case courseRouteSections.extraction:
      return courseRouteSections.extraction
    case courseRouteSections.review:
      return courseRouteSections.review
    case courseRouteSections.graph:
      return courseRouteSections.graph
    default:
      return null
  }
}

type RouteId = number | string

function courseDetailPath(courseId: RouteId) {
  return `${routePaths.courses}/${courseId}`
}

export const courseRoutes = {
  detail: courseDetailPath,
  resources: (courseId: RouteId) => `${courseDetailPath(courseId)}/${courseRouteSections.resources}`,
  extraction: (courseId: RouteId) => `${courseDetailPath(courseId)}/${courseRouteSections.extraction}`,
  review: (courseId: RouteId, taskId?: RouteId) => (
    taskId == null
      ? `${courseDetailPath(courseId)}/${courseRouteSections.review}`
      : `${courseDetailPath(courseId)}/${courseRouteSections.review}/${taskId}`
  ),
  graph: (courseId: RouteId) => `${courseDetailPath(courseId)}/${courseRouteSections.graph}`,
} as const

export const nodeRoutes = {
  detail: (nodeId: RouteId) => `${routePaths.nodes}/${nodeId}`,
} as const

export const learningPathRoutes = {
  detail: (nodeId?: RouteId) => nodeId == null ? routePaths.learningPath : `${routePaths.learningPath}/${nodeId}`,
} as const
