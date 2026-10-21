// Axios adapter for the public demo build: answers every API route from the in-memory database,
// so the real pages run unchanged without a backend.
import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import type { ApiSchemas } from '../api/adapters'
import { DEMO_ACCESS_TOKEN, DEMO_USER, DemoApiError, demoDatabase } from './mockDatabase'

type Params = Record<string, string>
type Handler = (request: { params: Params; query: URLSearchParams; body: unknown; config: InternalAxiosRequestConfig }) => unknown

type Route = { method: string; pattern: RegExp; keys: string[]; handler: Handler }

const routes: Route[] = []

function route(method: string, path: string, handler: Handler) {
  const keys: string[] = []
  const pattern = new RegExp(`^${path.replace(/:(\w+)/g, (_match, key: string) => {
    keys.push(key)
    return '([^/]+)'
  })}$`)
  routes.push({ method, pattern, keys, handler })
}

const db = demoDatabase()

const id = (params: Params, key: string) => Number(params[key])

function page<T>(items: T[], query: URLSearchParams, defaultSize: number) {
  const pageNumber = Math.max(1, Number(query.get('page') ?? 1))
  const pageSize = Math.max(1, Number(query.get('page_size') ?? defaultSize))
  return {
    items: items.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    total: items.length,
    page: pageNumber,
    page_size: pageSize,
  }
}

const newestFirst = <T extends { id: number }>(items: T[]) => [...items].sort((a, b) => b.id - a.id)

function candidateFilter(query: URLSearchParams) {
  const status = query.get('status')
  const taskId = query.get('task_id')
  return (item: { status: string; task_id: number }) =>
    (!taskId || item.task_id === Number(taskId))
    && (!status || (status === 'accepted' ? item.status === 'accepted' || item.status === 'edited' : item.status === status))
}

/* ---------------------------------------------------------------- auth & users */

route('post', '/auth/login', ({ body }) => {
  const { username } = body as ApiSchemas['LoginRequest']
  const user = db.users.find((item) => item.username === username) ?? db.user(DEMO_USER)
  return { access_token: DEMO_ACCESS_TOKEN, token_type: 'bearer', user }
})
route('post', '/auth/register', ({ body }) => db.register(body as ApiSchemas['UserCreate']))
route('get', '/auth/me', ({ config }) => {
  if (!config.headers.Authorization) throw new DemoApiError(401, 'Not authenticated')
  return db.user(DEMO_USER)
})
route('get', '/users', ({ query }) => page(db.users, query, 20))
route('patch', '/users/:userId/role', ({ params, body }) =>
  Object.assign(db.user(id(params, 'userId')), { role: (body as ApiSchemas['UserRoleUpdate']).role }))
route('patch', '/users/:userId/status', ({ params, body }) =>
  Object.assign(db.user(id(params, 'userId')), { is_active: (body as ApiSchemas['UserStatusUpdate']).is_active }))

/* ---------------------------------------------------------------- courses */

route('get', '/courses', ({ query }) => page(db.courses.map((course) => db.courseRead(course)), query, 20))
route('post', '/courses', ({ body }) => db.createCourse(body as ApiSchemas['CourseCreate']))
route('get', '/courses/:courseId', ({ params }) => db.courseRead(db.course(id(params, 'courseId'))))
route('patch', '/courses/:courseId', ({ params, body }) =>
  db.updateCourse(id(params, 'courseId'), body as ApiSchemas['CourseUpdate']))
route('delete', '/courses/:courseId', ({ params }) => db.deleteCourse(id(params, 'courseId')))

/* ---------------------------------------------------------------- resources & extraction */

route('get', '/courses/:courseId/resources', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return page(newestFirst(db.resources.filter((item) => item.course_id === courseId)), query, 20)
})
route('post', '/courses/:courseId/resources', async ({ params, body }) => {
  const file = body instanceof FormData ? body.get('file') : null
  if (!(file instanceof File)) throw new DemoApiError(400, 'No file uploaded')
  return db.addUpload(id(params, 'courseId'), file)
})
route('get', '/resources/:resourceId/segments', ({ params }) => {
  const resourceId = id(params, 'resourceId')
  db.resource(resourceId)
  return db.segments.filter((item) => item.resource_id === resourceId)
})
route('get', '/resources/:resourceId/open', ({ params }) => {
  const resource = db.resource(id(params, 'resourceId'))
  const text = db.segments
    .filter((item) => item.resource_id === resource.id)
    .map((item) => [item.title, item.content].filter(Boolean).join('\n'))
    .join('\n\n')
  return new Blob([`${resource.original_filename}\n\n${text || '（演示环境未保存这份文件的原件）'}`], { type: 'text/plain;charset=utf-8' })
})
route('get', '/extraction/llm', () => ({ enabled: true, configured: false, provider_host: null, model: null, missing: ['LLM_BASE_URL', 'LLM_API_KEY', 'LLM_MODEL'] }))
route('post', '/extraction/llm/test', () => ({ ok: false, latency_ms: null, message: '演示环境不连接真实大模型。' }))
route('post', '/resources/:resourceId/extract', ({ params }) => db.taskRead(db.startExtraction(id(params, 'resourceId'))))
route('get', '/extraction-tasks/:taskId', ({ params }) => db.taskRead(db.task(id(params, 'taskId'))))
route('get', '/courses/:courseId/extraction-tasks', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return page(newestFirst(db.tasks.filter((item) => item.course_id === courseId)).map((task) => db.taskRead(task)), query, 20)
})

/* ---------------------------------------------------------------- review */

route('get', '/courses/:courseId/review-summary', ({ params }) => db.reviewSummary(id(params, 'courseId')))
route('get', '/courses/:courseId/review-candidates/nodes', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return page(db.candidateNodes.filter((item) => item.course_id === courseId).filter(candidateFilter(query)), query, 50)
})
route('get', '/courses/:courseId/review-candidates/relations', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return page(db.candidateRelations.filter((item) => item.course_id === courseId).filter(candidateFilter(query)), query, 50)
})

function pendingNode(params: Params) {
  const candidate = db.candidateNodes.find((item) => item.id === id(params, 'candidateId'))
  if (!candidate) throw new DemoApiError(404, 'Candidate not found')
  if (candidate.status !== 'pending') throw new DemoApiError(409, 'Candidate has already been reviewed')
  return candidate
}

function pendingRelation(params: Params) {
  const candidate = db.candidateRelations.find((item) => item.id === id(params, 'candidateId'))
  if (!candidate) throw new DemoApiError(404, 'Candidate not found')
  if (candidate.status !== 'pending') throw new DemoApiError(409, 'Candidate has already been reviewed')
  return candidate
}

route('post', '/candidate-nodes/:candidateId/accept', ({ params }) => db.decideNode(pendingNode(params), 'accepted'))
route('post', '/candidate-nodes/:candidateId/accept-with-edit', ({ params, body }) =>
  db.decideNode(pendingNode(params), 'edited', body as ApiSchemas['CandidateNodeEdit']))
route('post', '/candidate-nodes/:candidateId/reject', ({ params, body }) =>
  db.rejectCandidate(pendingNode(params), (body as ApiSchemas['RejectRequest'] | undefined)?.review_note))
route('post', '/candidate-relations/:candidateId/accept', ({ params }) => db.decideRelation(pendingRelation(params), 'accepted'))
route('post', '/candidate-relations/:candidateId/accept-with-edit', ({ params, body }) =>
  db.decideRelation(pendingRelation(params), 'edited', undefined, body as ApiSchemas['CandidateRelationEdit']))
route('post', '/candidate-relations/:candidateId/reject', ({ params, body }) =>
  db.rejectCandidate(pendingRelation(params), (body as ApiSchemas['RejectRequest'] | undefined)?.review_note))
route('post', '/extraction-tasks/:taskId/bulk-accept', ({ params, body }) =>
  db.bulkAccept(id(params, 'taskId'), (body as ApiSchemas['BulkAcceptRequest']).min_confidence))

/* ---------------------------------------------------------------- graph & search */

route('get', '/courses/:courseId/graph', ({ params }) => db.graph(id(params, 'courseId')))
route('get', '/courses/:courseId/nodes', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return page(db.nodes.filter((item) => item.course_id === courseId), query, 50)
})
route('get', '/nodes/:nodeId', ({ params }) => db.nodeDetail(id(params, 'nodeId')))
route('get', '/nodes/:nodeId/learning-path', ({ params }) => db.learningPath(id(params, 'nodeId')))
route('get', '/courses/:courseId/search', ({ params, query }) => {
  const courseId = id(params, 'courseId')
  db.course(courseId)
  return db.search(courseId, query.get('keyword') ?? '')
})

/* ---------------------------------------------------------------- adapter */

const latency = () => new Promise((resolve) => window.setTimeout(resolve, 120 + Math.random() * 180))

function parseBody(data: unknown) {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data) as unknown
  } catch {
    return data
  }
}

function toQuery(config: InternalAxiosRequestConfig, search: string) {
  const query = new URLSearchParams(search)
  Object.entries((config.params ?? {}) as Record<string, unknown>).forEach(([key, value]) => {
    if (value !== undefined && value !== null) query.set(key, String(value))
  })
  return query
}

export const demoAdapter: AxiosAdapter = async (config) => {
  const url = new URL(config.url ?? '', 'http://demo.local')
  const path = url.pathname.replace(/^\/api(?=\/)/, '').replace(/\/$/, '')
  const method = (config.method ?? 'get').toLowerCase()
  const respond = (status: number, data: unknown): AxiosResponse => ({
    data,
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
    config,
  })

  await latency()
  if (config.signal?.aborted) throw new AxiosError('canceled', AxiosError.ERR_CANCELED, config)

  for (const candidate of routes) {
    if (candidate.method !== method) continue
    const match = candidate.pattern.exec(path)
    if (!match) continue
    const params = Object.fromEntries(candidate.keys.map((key, index) => [key, decodeURIComponent(match[index + 1] ?? '')]))
    try {
      const data = await candidate.handler({ params, query: toQuery(config, url.search), body: parseBody(config.data), config })
      return respond(method === 'post' && /\/(courses|resources)$/.test(path) ? 201 : 200, structuredClone(data))
    } catch (error) {
      if (!(error instanceof DemoApiError)) throw error
      const response = respond(error.status, { detail: error.message })
      throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, null, response)
    }
  }

  const response = respond(404, { detail: '演示环境没有这个接口。' })
  throw new AxiosError('Not Found', AxiosError.ERR_BAD_REQUEST, config, null, response)
}
