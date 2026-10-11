import type { Course } from './course'
import type { ExtractionTask } from './extraction'
import type { GraphNode } from './graph'

type DashboardNextActionBase = {
  label: string
  description: string
  tone: 'primary' | 'success' | 'warning' | 'info'
}

export type DashboardCourseDestination = 'review' | 'extraction' | 'resources' | 'course'

export type DashboardNextAction =
  | (DashboardNextActionBase & { kind: 'link'; destination: DashboardCourseDestination })
  | (DashboardNextActionBase & { kind: 'task' })

export type DashboardNextActionView =
  | (DashboardNextActionBase & { kind: 'link'; href: string })
  | (DashboardNextActionBase & { kind: 'task' })

export type DashboardReportSnapshot = {
  course: Course
  totals: {
    nodes: number
    relations: number
    resources: number
  }
  nodes: GraphNode[]
  tasks: ExtractionTask[]
}
