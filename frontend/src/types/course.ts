import type { components } from './api.generated'

type ApiCourse = components['schemas']['CourseRead']

export type Course = ApiCourse

export type CourseCreatePayload = components['schemas']['CourseCreate']

export type CourseUpdatePayload = components['schemas']['CourseUpdate']

export type CourseSort = 'knowledge' | 'name' | 'newest'

export type CourseSortOption = {
  value: CourseSort
  label: string
}
