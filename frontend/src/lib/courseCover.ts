import type { Course } from '../types'

const fallbackByCode: Record<string, string> = {
  'UIQA-AI': '/images/course-ai-foundations-v2.png',
  'UIQA-DS': '/images/course-data-structures-v2.png',
  'UIQA-ML': '/images/course-machine-learning-v2.png',
  'UIQA-NET': '/images/course-computer-networks-v2.png',
  'UIQA-DB': '/images/course-database-principles-v2.png',
  'UIQA-OS': '/images/course-operating-systems-v2.png',
}

const retiredDefaultCovers = new Set([
  '/images/course-ai-foundations.jpg',
  '/images/course-data-structures.jpg',
  '/images/course-machine-learning.jpg',
  '/images/course-computer-networks.jpg',
  '/images/course-database-principles.jpg',
  '/images/course-operating-systems.jpg',
])

const generatedCoverPaths = new Set(Object.values(fallbackByCode))

export function resolveCourseCover(course: Course): string {
  const url = course.cover_url || ''
  const code = (course.code || '').toUpperCase()
  const name = (course.name || '').toLowerCase()

  if (url && !retiredDefaultCovers.has(url) && !generatedCoverPaths.has(url)) return url
  const exactFallback = fallbackByCode[code]
  if (exactFallback) return exactFallback
  if (code.includes('AI') || name.includes('人工智') || name.includes('ai')) return fallbackByCode['UIQA-AI']!
  if (code.includes('DS') || name.includes('数据结构')) return fallbackByCode['UIQA-DS']!
  if (code.includes('ML') || name.includes('机器学')) return fallbackByCode['UIQA-ML']!
  if (code.includes('NET') || name.includes('网络')) return fallbackByCode['UIQA-NET']!
  if (code.includes('DB') || name.includes('数据库')) return fallbackByCode['UIQA-DB']!
  if (code.includes('OS') || name.includes('操作')) return fallbackByCode['UIQA-OS']!
  return fallbackByCode['UIQA-AI']!
}
