// In-memory stand-in for the FastAPI backend, used only by the public demo build.
// It mirrors the backend's rules (graph_service, review_decisions, search_service) closely
// enough that every real page behaves as it does against the server.
import type { ApiSchemas } from '../api/adapters'
import {
  seedCourses,
  seedUsers,
  type SeedCandidate,
  type SeedNode,
  type SeedRelation,
  type SeedResource,
} from './seed'

type Course = Omit<ApiSchemas['CourseRead'], 'resource_count' | 'node_count' | 'relation_count'>
type Resource = ApiSchemas['ResourceRead']
type Segment = ApiSchemas['SegmentRead']
type Node = ApiSchemas['NodeRead']
type Relation = ApiSchemas['RelationRead']
type Task = Omit<
  ApiSchemas['ExtractionTaskRead'],
  'candidate_node_count' | 'candidate_relation_count' | 'pending_candidate_node_count' | 'pending_candidate_relation_count'
>
type CandidateNode = ApiSchemas['CandidateNodeRead']
type CandidateRelation = ApiSchemas['CandidateRelationRead']
type User = ApiSchemas['UserRead']
type ReviewCounts = ApiSchemas['ReviewCounts']

const MOCK_NOTES = ['正在阅读资料，等待模型开始分析…', '模型正在组织输出…', '已识别 3 个知识点：栈、队列、线性表', '已识别 7 个知识点：二叉树、堆、图', '本批分析完成，校验中…']

export class DemoApiError extends Error {
  readonly status: number

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
  }
}

const notFound = (what: string) => new DemoApiError(404, `${what} not found`)

const DEMO_USER_ID = 1
const MODEL_NAME = 'deepseek-chat'
const PROMPT_VERSION = 'kg-extract-v3'

/** The extraction "takes" this long in the demo, so the polling UI is visible. */
const EXTRACTION_QUEUE_MS = 1200
const EXTRACTION_RUN_MS = 4200

function stableConfidence(name: string) {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return Math.round((0.78 + (hash % 190) / 1000) * 100) / 100
}

function shiftIso(iso: string, minutes: number) {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString()
}

function now() {
  return new Date().toISOString()
}

function nodeKeywordsText(keywords: string[] | null | undefined) {
  return keywords?.length ? keywords.join(' ') : null
}

/** Planned output of an extraction run that has not happened yet. */
type PendingExtraction = {
  nodes: (SeedCandidate & { chapter: string | null })[]
  relations: SeedRelation[]
}

class MockDatabase {
  courses: Course[] = []
  resources: Resource[] = []
  segments: Segment[] = []
  nodes: Node[] = []
  relations: Relation[] = []
  tasks: Task[] = []
  candidateNodes: CandidateNode[] = []
  candidateRelations: CandidateRelation[] = []
  users: User[] = []
  /** What each never-extracted resource will yield, keyed by resource id. */
  plannedExtractions = new Map<number, PendingExtraction>()
  /** When each running task started, keyed by task id. */
  taskStartedAt = new Map<number, number>()

  private ids = { course: 0, resource: 0, segment: 0, node: 0, relation: 0, task: 0, candidateNode: 0, candidateRelation: 0, user: 0 }

  constructor() {
    seedUsers.forEach((user) => {
      this.users.push({ id: ++this.ids.user, ...user })
    })
    seedCourses.forEach((seed) => {
      const course: Course = {
        id: ++this.ids.course,
        name: seed.name,
        code: seed.code,
        description: seed.description,
        cover_url: null,
        created_by: DEMO_USER_ID,
        created_at: seed.createdAt,
        updated_at: seed.createdAt,
      }
      this.courses.push(course)
      seed.resources.forEach((resource) => this.seedResource(course.id, resource))
      course.updated_at = seed.resources
        .map((resource) => resource.extractedAt ?? resource.createdAt)
        .reduce((latest, at) => (at > latest ? at : latest), course.updated_at)
    })
  }

  /* ------------------------------------------------------------ seeding */

  private seedResource(courseId: number, seed: SeedResource) {
    const resource: Resource = {
      id: ++this.ids.resource,
      course_id: courseId,
      filename: seed.filename,
      original_filename: seed.filename,
      file_type: seed.fileType,
      file_size: seed.fileSize,
      parse_status: 'parsed',
      uploaded_by: DEMO_USER_ID,
      created_at: seed.createdAt,
      updated_at: seed.createdAt,
      preview_text: null,
    }
    this.resources.push(resource)

    // Segments hold the evidence of every node "found" in them, including the ones still in review.
    const extra = [...(seed.pendingNodes ?? []), ...(seed.rejectedNodes ?? [])]
    const segmentByTitle = new Map<string, Segment>()
    const planned: PendingExtraction = { nodes: [], relations: seed.relations }

    seed.chapters.forEach(({ chapter, segments }) => {
      segments.forEach((segmentSeed, index) => {
        const sentences = [
          ...(index === 0 ? [chapter.evidence] : []),
          segmentSeed.lead,
          ...segmentSeed.nodes.map((item) => item.evidence),
          ...extra.filter((item) => item.segment === segmentSeed.title).map((item) => item.evidence),
        ]
        const content = sentences.join('')
        const segment: Segment = {
          id: ++this.ids.segment,
          course_id: courseId,
          resource_id: resource.id,
          segment_index: this.segments.filter((item) => item.resource_id === resource.id).length,
          title: segmentSeed.title,
          content,
          position_label: `第 ${this.segments.filter((item) => item.resource_id === resource.id).length + 1} 段`,
          char_count: content.length,
        }
        this.segments.push(segment)
        segmentByTitle.set(segmentSeed.title, segment)

        const found = index === 0 ? [chapter, ...segmentSeed.nodes] : segmentSeed.nodes
        found.forEach((item) => {
          planned.nodes.push({
            ...item,
            chapter: item.type === '章节' ? null : chapter.name,
            confidence: item.type === '章节' ? 0.97 : stableConfidence(item.name),
            segment: segmentSeed.title,
          })
        })
      })
    })
    resource.preview_text = this.segments.find((item) => item.resource_id === resource.id)?.content.slice(0, 160) ?? null

    if (seed.state === 'fresh') {
      this.plannedExtractions.set(resource.id, planned)
      return
    }

    const extractedAt = seed.extractedAt ?? seed.createdAt
    const task = this.createTask(resource, 'completed', extractedAt)
    planned.nodes.forEach((item) => {
      const candidate = this.addCandidateNode(task, item, segmentByTitle.get(item.segment)?.id ?? null, extractedAt)
      this.decideNode(candidate, 'accepted', undefined, shiftIso(extractedAt, 30))
    })
    planned.relations.forEach((relation) => {
      const candidate = this.addCandidateRelation(task, relation, extractedAt, segmentByTitle)
      this.decideRelation(candidate, 'accepted', shiftIso(extractedAt, 32))
    })
    seed.pendingNodes?.forEach((item) => {
      this.addCandidateNode(task, { ...item, chapter: null }, segmentByTitle.get(item.segment)?.id ?? null, extractedAt)
    })
    seed.pendingRelations?.forEach((relation) => this.addCandidateRelation(task, relation, extractedAt, segmentByTitle))
    seed.rejectedNodes?.forEach((item) => {
      const candidate = this.addCandidateNode(task, { ...item, chapter: null }, segmentByTitle.get(item.segment)?.id ?? null, extractedAt)
      Object.assign(candidate, {
        status: 'rejected',
        reviewed_by: DEMO_USER_ID,
        reviewed_at: shiftIso(extractedAt, 31),
        review_note: item.reviewNote,
      })
    })
  }

  private createTask(resource: Resource, status: Task['status'], at: string): Task {
    const task: Task = {
      id: ++this.ids.task,
      course_id: resource.course_id,
      resource_id: resource.id,
      mode: 'hybrid',
      status,
      prompt_version: PROMPT_VERSION,
      model_name: MODEL_NAME,
      error_message: null,
      progress_done: null,
      progress_total: null,
      progress_partial: null,
      progress_note: null,
      created_at: at,
      updated_at: at,
    }
    this.tasks.push(task)
    return task
  }

  private addCandidateNode(
    task: Task,
    item: SeedNode & { confidence: number; chapter: string | null },
    segmentId: number | null,
    at: string,
  ) {
    const candidate: CandidateNode = {
      id: ++this.ids.candidateNode,
      task_id: task.id,
      course_id: task.course_id,
      resource_id: task.resource_id,
      source_segment_id: segmentId,
      name: item.name,
      type: item.type,
      chapter: item.chapter,
      description: item.description || null,
      keywords: item.keywords,
      keywords_text: nodeKeywordsText(item.keywords),
      confidence: item.confidence,
      evidence_text: item.evidence,
      status: 'pending',
      final_node_id: null,
      reviewed_by: null,
      reviewed_at: null,
      edited_payload: null,
      review_note: null,
      created_at: at,
    }
    this.candidateNodes.push(candidate)
    return candidate
  }

  private addCandidateRelation(
    task: Task,
    [source, target, type, confidence]: SeedRelation,
    at: string,
    segmentByTitle?: Map<string, Segment>,
  ) {
    const evidenceSegment = segmentByTitle
      ? [...segmentByTitle.values()].find((segment) => segment.content.includes(target) && segment.content.includes(source))
        ?? [...segmentByTitle.values()].find((segment) => segment.content.includes(target))
      : undefined
    const candidate: CandidateRelation = {
      id: ++this.ids.candidateRelation,
      task_id: task.id,
      course_id: task.course_id,
      resource_id: task.resource_id,
      source_segment_id: evidenceSegment?.id ?? null,
      source_name: source,
      target_name: target,
      relation_type: type,
      confidence: confidence ?? stableConfidence(source + target),
      evidence_text: evidenceSegment ? this.sentenceMentioning(evidenceSegment.content, target) : null,
      status: 'pending',
      final_relation_id: null,
      reviewed_by: null,
      reviewed_at: null,
      edited_payload: null,
      review_note: null,
      auto_created_nodes: null,
      created_at: at,
    }
    this.candidateRelations.push(candidate)
    return candidate
  }

  private sentenceMentioning(content: string, term: string) {
    return content.split(/(?<=[。！？])/).find((sentence) => sentence.includes(term)) ?? null
  }

  /* ------------------------------------------------------------ review decisions */

  private findNodeByName(courseId: number, name: string) {
    return this.nodes.find((item) => item.course_id === courseId && item.name === name)
  }

  private createNode(courseId: number, fields: Partial<Node> & { name: string }, candidate?: CandidateNode | CandidateRelation): Node {
    const at = now()
    const created: Node = {
      id: ++this.ids.node,
      course_id: courseId,
      name: fields.name,
      type: fields.type ?? '概念',
      chapter: fields.chapter ?? null,
      description: fields.description ?? null,
      keywords: fields.keywords ?? [],
      keywords_text: nodeKeywordsText(fields.keywords),
      evidence_text: fields.evidence_text ?? null,
      source_resource_id: candidate?.resource_id ?? null,
      source_candidate_id: candidate && 'name' in candidate ? candidate.id : null,
      created_by_ai: true,
      created_by: DEMO_USER_ID,
      updated_by: DEMO_USER_ID,
      created_at: fields.created_at ?? at,
      updated_at: fields.created_at ?? at,
    }
    this.nodes.push(created)
    return created
  }

  decideNode(candidate: CandidateNode, status: 'accepted' | 'edited', edit?: ApiSchemas['CandidateNodeEdit'], at = now()) {
    const fields = edit ?? candidate
    const existing = this.findNodeByName(candidate.course_id, fields.name)
    const final = existing ?? this.createNode(candidate.course_id, {
      name: fields.name,
      type: fields.type,
      chapter: fields.chapter ?? null,
      description: fields.description ?? null,
      keywords: fields.keywords ?? [],
      evidence_text: fields.evidence_text ?? null,
      created_at: at,
    }, candidate)
    Object.assign(candidate, {
      status,
      final_node_id: final.id,
      reviewed_by: DEMO_USER_ID,
      reviewed_at: at,
      edited_payload: edit ? { ...edit } : null,
      review_note: edit?.review_note ?? null,
    })
    return candidate
  }

  decideRelation(candidate: CandidateRelation, status: 'accepted' | 'edited', at = now(), edit?: ApiSchemas['CandidateRelationEdit']) {
    const fields = edit ?? candidate
    if (fields.source_name === fields.target_name) throw new DemoApiError(400, 'Relation endpoints must be different')
    const autoCreated: { id: number; name: string }[] = []
    const endpoint = (name: string) => {
      const found = this.findNodeByName(candidate.course_id, name)
      if (found) return found
      const created = this.createNode(candidate.course_id, { name, created_at: at }, candidate)
      autoCreated.push({ id: created.id, name: created.name })
      return created
    }
    const source = endpoint(fields.source_name)
    const target = endpoint(fields.target_name)
    const duplicate = this.relations.find((item) =>
      item.course_id === candidate.course_id
      && item.source_node_id === source.id
      && item.target_node_id === target.id
      && item.relation_type === fields.relation_type)
    const relation = duplicate ?? this.addRelation(candidate, source.id, target.id, fields.relation_type, fields.confidence ?? candidate.confidence, at)
    Object.assign(candidate, {
      status,
      final_relation_id: relation.id,
      reviewed_by: DEMO_USER_ID,
      reviewed_at: at,
      edited_payload: edit ? { ...edit } : null,
      review_note: edit?.review_note ?? null,
      auto_created_nodes: autoCreated.length ? autoCreated : null,
    })
    return candidate
  }

  private addRelation(candidate: CandidateRelation, sourceId: number, targetId: number, type: string, confidence: number | null, at: string) {
    const relation: Relation = {
      id: ++this.ids.relation,
      course_id: candidate.course_id,
      source_node_id: sourceId,
      target_node_id: targetId,
      relation_type: type,
      confidence,
      evidence_text: candidate.evidence_text,
      source_resource_id: candidate.resource_id,
      source_candidate_id: candidate.id,
      created_by_ai: true,
      created_by: DEMO_USER_ID,
      updated_by: DEMO_USER_ID,
      created_at: at,
      updated_at: at,
    }
    this.relations.push(relation)
    return relation
  }

  rejectCandidate(candidate: CandidateNode | CandidateRelation, note?: string | null) {
    Object.assign(candidate, {
      status: 'rejected',
      reviewed_by: DEMO_USER_ID,
      reviewed_at: now(),
      review_note: note ?? null,
    })
    return candidate
  }

  /* ------------------------------------------------------------ extraction */

  startExtraction(resourceId: number) {
    const resource = this.resource(resourceId)
    if (resource.parse_status === 'failed') throw new DemoApiError(400, 'Resource has not been parsed')
    const running = this.tasks.find((task) => task.resource_id === resourceId && (task.status === 'pending' || task.status === 'running'))
    if (running) throw new DemoApiError(409, '该资料已有正在进行的抽取任务')
    const task = this.createTask(resource, 'pending', now())
    this.taskStartedAt.set(task.id, Date.now())
    return task
  }

  /** Advances a running task by wall-clock time; called whenever a task is read. */
  advance(task: Task) {
    const startedAt = this.taskStartedAt.get(task.id)
    if (startedAt === undefined) return task
    const elapsed = Date.now() - startedAt
    if (elapsed < EXTRACTION_QUEUE_MS) return task
    if (elapsed < EXTRACTION_QUEUE_MS + EXTRACTION_RUN_MS) {
      if (task.status !== 'running') Object.assign(task, { status: 'running', updated_at: now() })
      const share = (elapsed - EXTRACTION_QUEUE_MS) / EXTRACTION_RUN_MS
      Object.assign(task, { progress_total: 1, progress_done: 0, progress_partial: share < 0.2 ? 0 : Math.min(0.95, share), progress_note: MOCK_NOTES[Math.min(MOCK_NOTES.length - 1, Math.floor(share * MOCK_NOTES.length))] })
      return task
    }
    this.taskStartedAt.delete(task.id)
    this.completeExtraction(task)
    return task
  }

  private completeExtraction(task: Task) {
    const at = now()
    const plan = this.plannedExtractions.get(task.resource_id) ?? this.ruleBasedPlan(task.resource_id)
    const segments = this.segments.filter((segment) => segment.resource_id === task.resource_id)
    const segmentByTitle = new Map(segments.map((segment) => [segment.title ?? String(segment.id), segment]))
    // A rerun only proposes what is not already a candidate of the course.
    const known = new Set(this.candidateNodes.filter((item) => item.course_id === task.course_id).map((item) => item.name))
    plan.nodes
      .filter((item) => !known.has(item.name))
      .forEach((item) => this.addCandidateNode(task, item, segmentByTitle.get(item.segment)?.id ?? null, at))
    const knownRelations = new Set(this.candidateRelations
      .filter((item) => item.course_id === task.course_id)
      .map((item) => `${item.source_name}|${item.target_name}|${item.relation_type}`))
    plan.relations
      .filter(([source, target, type]) => !knownRelations.has(`${source}|${target}|${type}`))
      .forEach((relation) => this.addCandidateRelation(task, relation, at, segmentByTitle))
    Object.assign(task, { status: 'completed', updated_at: at })
  }

  /**
   * For files uploaded during the visit: the local rule pass only, which finds the course
   * vocabulary it already knows in the text. There is no model behind the demo.
   */
  private ruleBasedPlan(resourceId: number): PendingExtraction {
    const segments = this.segments.filter((segment) => segment.resource_id === resourceId)
    const vocabulary = new Map<string, SeedNode>()
    const relations: SeedRelation[] = []
    seedCourses.forEach((course) => course.resources.forEach((resource) => {
      resource.chapters.forEach(({ segments: seeded }) => seeded.forEach((segment) => segment.nodes.forEach((item) => vocabulary.set(item.name, item))))
      relations.push(...resource.relations)
    }))
    const nodes: PendingExtraction['nodes'] = []
    segments.forEach((segment) => {
      vocabulary.forEach((item, name) => {
        if (!segment.content.includes(name) || nodes.some((found) => found.name === name)) return
        nodes.push({
          ...item,
          chapter: null,
          evidence: this.sentenceMentioning(segment.content, name) ?? item.evidence,
          confidence: Math.max(0.6, stableConfidence(name) - 0.12),
          segment: segment.title ?? String(segment.id),
        })
      })
    })
    const found = new Set(nodes.map((item) => item.name))
    return {
      nodes,
      relations: relations.filter(([source, target, type]) => type !== '包含关系' && found.has(source) && found.has(target)),
    }
  }

  async addUpload(courseId: number, file: File) {
    this.course(courseId)
    const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
    const at = now()
    const resource: Resource = {
      id: ++this.ids.resource,
      course_id: courseId,
      filename: file.name,
      original_filename: file.name,
      file_type: extension,
      file_size: file.size,
      parse_status: 'parsed',
      uploaded_by: DEMO_USER_ID,
      created_at: at,
      updated_at: at,
      preview_text: null,
    }
    // Only plain text can be read in the browser; PDF and Word parsing lives on the server.
    if (extension !== 'txt') {
      resource.parse_status = 'failed'
      resource.preview_text = '演示环境只在浏览器里解析 .txt 文本；PDF 与 Word 的解析在服务端完成。'
      this.resources.push(resource)
      return resource
    }
    const text = (await file.text()).replace(/\r\n/g, '\n').trim()
    const paragraphs = text.split(/\n{2,}/).map((item) => item.replace(/\s*\n\s*/g, '')).filter(Boolean)
    paragraphs.slice(0, 40).forEach((content, index) => {
      this.segments.push({
        id: ++this.ids.segment,
        course_id: courseId,
        resource_id: resource.id,
        segment_index: index,
        title: null,
        content,
        position_label: `第 ${index + 1} 段`,
        char_count: content.length,
      })
    })
    resource.preview_text = text.slice(0, 160) || null
    this.resources.push(resource)
    return resource
  }

  /* ------------------------------------------------------------ reads */

  course(id: number) {
    const course = this.courses.find((item) => item.id === id)
    if (!course) throw notFound('Course')
    return course
  }

  courseRead(course: Course): ApiSchemas['CourseRead'] {
    return {
      ...course,
      resource_count: this.resources.filter((item) => item.course_id === course.id).length,
      node_count: this.nodes.filter((item) => item.course_id === course.id).length,
      relation_count: this.relations.filter((item) => item.course_id === course.id).length,
    }
  }

  createCourse(payload: ApiSchemas['CourseCreate']) {
    const at = now()
    const course: Course = {
      id: ++this.ids.course,
      name: payload.name,
      code: payload.code ?? null,
      description: payload.description ?? null,
      cover_url: payload.cover_url ?? null,
      created_by: DEMO_USER_ID,
      created_at: at,
      updated_at: at,
    }
    this.courses.push(course)
    return this.courseRead(course)
  }

  updateCourse(id: number, payload: ApiSchemas['CourseUpdate']) {
    const course = this.course(id)
    if (payload.name != null) course.name = payload.name
    if (payload.code !== undefined) course.code = payload.code || null
    if (payload.description !== undefined) course.description = payload.description || null
    course.updated_at = now()
    return this.courseRead(course)
  }

  deleteCourse(id: number) {
    this.course(id)
    const taskIds = new Set(this.tasks.filter((item) => item.course_id === id).map((item) => item.id))
    const resourceIds = new Set(this.resources.filter((item) => item.course_id === id).map((item) => item.id))
    this.courses = this.courses.filter((item) => item.id !== id)
    this.resources = this.resources.filter((item) => item.course_id !== id)
    this.segments = this.segments.filter((item) => !resourceIds.has(item.resource_id))
    this.nodes = this.nodes.filter((item) => item.course_id !== id)
    this.relations = this.relations.filter((item) => item.course_id !== id)
    this.tasks = this.tasks.filter((item) => item.course_id !== id)
    this.candidateNodes = this.candidateNodes.filter((item) => !taskIds.has(item.task_id))
    this.candidateRelations = this.candidateRelations.filter((item) => !taskIds.has(item.task_id))
    return { ok: true }
  }

  resource(id: number) {
    const resource = this.resources.find((item) => item.id === id)
    if (!resource) throw notFound('Resource')
    return resource
  }

  task(id: number) {
    const task = this.tasks.find((item) => item.id === id)
    if (!task) throw notFound('Extraction task')
    return task
  }

  taskRead(task: Task): ApiSchemas['ExtractionTaskRead'] {
    this.advance(task)
    const nodes = this.candidateNodes.filter((item) => item.task_id === task.id)
    const relations = this.candidateRelations.filter((item) => item.task_id === task.id)
    return {
      ...task,
      candidate_node_count: nodes.length,
      candidate_relation_count: relations.length,
      pending_candidate_node_count: nodes.filter((item) => item.status === 'pending').length,
      pending_candidate_relation_count: relations.filter((item) => item.status === 'pending').length,
    }
  }

  node(id: number) {
    const found = this.nodes.find((item) => item.id === id)
    if (!found) throw notFound('Node')
    return found
  }

  graph(courseId: number): ApiSchemas['GraphResponse'] {
    this.course(courseId)
    return {
      nodes: this.nodes.filter((item) => item.course_id === courseId).map((item) => this.graphNode(item)),
      edges: this.relations
        .filter((item) => item.course_id === courseId)
        .map((item) => ({
          id: `edge-${item.id}`,
          relation_id: item.id,
          source: `node-${item.source_node_id}`,
          target: `node-${item.target_node_id}`,
          label: item.relation_type,
          relation_type: item.relation_type,
        })),
    }
  }

  graphNode(item: Node): ApiSchemas['GraphNode'] {
    return {
      id: `node-${item.id}`,
      node_id: item.id,
      label: item.name,
      type: item.type,
      chapter: item.chapter ?? null,
      description: item.description ?? null,
    }
  }

  nodeDetail(id: number): ApiSchemas['NodeDetail'] {
    const target = this.node(id)
    const groups: Record<'prerequisites' | 'successors' | 'related' | 'applications' | 'contains' | 'contained_by', number[]> = {
      prerequisites: [], successors: [], related: [], applications: [], contains: [], contained_by: [],
    }
    this.relations
      .filter((rel) => rel.course_id === target.course_id && (rel.source_node_id === id || rel.target_node_id === id))
      .forEach((rel) => {
        const isSource = rel.source_node_id === id
        const other = isSource ? rel.target_node_id : rel.source_node_id
        if (rel.relation_type === '前置关系') groups[isSource ? 'successors' : 'prerequisites'].push(other)
        else if (rel.relation_type === '相关关系') groups.related.push(other)
        else if (rel.relation_type === '应用关系' && isSource) groups.applications.push(other)
        else if (rel.relation_type === '包含关系') groups[isSource ? 'contains' : 'contained_by'].push(other)
      })
    const resolve = (ids: number[]) => [...new Set(ids)].map((nodeId) => this.node(nodeId))
    return {
      ...target,
      prerequisites: resolve(groups.prerequisites),
      successors: resolve(groups.successors),
      related: resolve(groups.related),
      applications: resolve(groups.applications),
      contains: resolve(groups.contains),
      contained_by: resolve(groups.contained_by),
    }
  }

  learningPath(id: number, maxDepth = 8): ApiSchemas['LearningPathResponse'] {
    const target = this.nodes.find((item) => item.id === id)
    if (!target) return { target_node_id: id, path: [] }
    const visited = new Set<number>()
    const ordered: Node[] = []
    const visit = (currentId: number, depth: number) => {
      if (depth > maxDepth || visited.has(currentId)) return
      const current = this.nodes.find((item) => item.id === currentId && item.course_id === target.course_id)
      if (!current) return
      visited.add(currentId)
      this.relations
        .filter((rel) => rel.course_id === target.course_id && rel.target_node_id === currentId && rel.relation_type === '前置关系')
        .sort((a, b) => a.source_node_id - b.source_node_id || a.id - b.id)
        .forEach((rel) => visit(rel.source_node_id, depth + 1))
      ordered.push(current)
    }
    visit(id, 0)
    return { target_node_id: id, path: ordered.map((item) => this.graphNode(item)) }
  }

  search(courseId: number, keyword: string): ApiSchemas['SearchResult'][] {
    const needle = keyword.trim().toLowerCase()
    if (!needle) return []
    return this.nodes
      .filter((item) => item.course_id === courseId)
      .filter((item) => [item.name, item.description, item.chapter, item.keywords_text]
        .some((field) => field?.toLowerCase().includes(needle)))
      .slice(0, 20)
      .map((item) => ({ node_id: item.id, name: item.name, type: item.type, chapter: item.chapter ?? null, relation_type: null }))
  }

  reviewCounts(items: { status: string }[]): ReviewCounts {
    return {
      pending: items.filter((item) => item.status === 'pending').length,
      accepted: items.filter((item) => item.status === 'accepted' || item.status === 'edited').length,
      rejected: items.filter((item) => item.status === 'rejected').length,
    }
  }

  reviewSummary(courseId: number): ApiSchemas['ReviewSummary'] {
    this.course(courseId)
    const nodeCounts = this.reviewCounts(this.candidateNodes.filter((item) => item.course_id === courseId))
    const relationCounts = this.reviewCounts(this.candidateRelations.filter((item) => item.course_id === courseId))
    return {
      course_id: courseId,
      counts: {
        pending: nodeCounts.pending + relationCounts.pending,
        accepted: nodeCounts.accepted + relationCounts.accepted,
        rejected: nodeCounts.rejected + relationCounts.rejected,
      },
      node_counts: nodeCounts,
      relation_counts: relationCounts,
      tasks: this.tasks
        .filter((task) => task.course_id === courseId)
        .sort((a, b) => b.id - a.id)
        .map((task) => this.taskRead(task)),
    }
  }

  bulkAccept(taskId: number, minConfidence: number): ApiSchemas['BulkAcceptResponse'] {
    this.task(taskId)
    let acceptedNodes = 0
    let acceptedRelations = 0
    const failedRelations: ApiSchemas['BulkAcceptFailure'][] = []
    this.candidateNodes
      .filter((item) => item.task_id === taskId && item.status === 'pending' && item.confidence >= minConfidence)
      .forEach((item) => {
        this.decideNode(item, 'accepted')
        acceptedNodes += 1
      })
    this.candidateRelations
      .filter((item) => item.task_id === taskId && item.status === 'pending' && item.confidence >= minConfidence)
      .forEach((item) => {
        try {
          this.decideRelation(item, 'accepted')
          acceptedRelations += 1
        } catch (error) {
          failedRelations.push({ candidate_id: item.id, reason: error instanceof Error ? error.message : 'failed' })
        }
      })
    return { accepted_nodes: acceptedNodes, accepted_relations: acceptedRelations, failed_nodes: [], failed_relations: failedRelations }
  }

  user(id: number) {
    const user = this.users.find((item) => item.id === id)
    if (!user) throw notFound('User')
    return user
  }

  register(payload: ApiSchemas['UserCreate']) {
    if (this.users.some((item) => item.username === payload.username)) throw new DemoApiError(400, 'Username already registered')
    const user: User = {
      id: ++this.ids.user,
      username: payload.username,
      email: payload.email,
      role: 'user',
      is_active: true,
      created_at: now(),
    }
    this.users.push(user)
    return user
  }
}

export const DEMO_ACCESS_TOKEN = 'public-demo-token'
export const DEMO_USER = DEMO_USER_ID

let database: MockDatabase | null = null

export function demoDatabase() {
  database ??= new MockDatabase()
  return database
}
