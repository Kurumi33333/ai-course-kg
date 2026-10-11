import type { components } from './api.generated'

export type Role = components['schemas']['UserRead']['role']

export { roles } from './backendVocabulary.generated'

type ApiPage = components['schemas']['Page_CourseRead_']

export type Page<T> = Omit<ApiPage, 'items'> & {
  items: T[]
}
