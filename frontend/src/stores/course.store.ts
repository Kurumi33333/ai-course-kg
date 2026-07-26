import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { courseApi } from '../api'
import type { Course } from '../types'

export const useCourseStore = defineStore('course', () => {
  const courses = ref<Course[]>([])
  const currentCourse = ref<Course | null>(null)
  const coursesByActivity = computed(() => [...courses.value].sort(
    (a, b) => b.node_count - a.node_count
      || b.resource_count - a.resource_count
      || b.relation_count - a.relation_count
      || a.id - b.id,
  ))
  const featuredCourse = computed(() => coursesByActivity.value[0] || null)

  async function loadCourses() {
    courses.value = (await courseApi.list()).items
  }

  async function loadCourse(id: number) {
    currentCourse.value = await courseApi.detail(id)
  }

  return { courses, currentCourse, coursesByActivity, featuredCourse, loadCourses, loadCourse }
})
