import { defineStore } from 'pinia'
import { ref } from 'vue'
import { courseApi } from '../api'
import type { Course } from '../types'

export const useCourseStore = defineStore('course', () => {
  const courses = ref<Course[]>([])
  const currentCourse = ref<Course | null>(null)

  async function loadCourses() {
    courses.value = (await courseApi.list()).items
  }

  async function loadCourse(id: number) {
    currentCourse.value = await courseApi.detail(id)
  }

  return { courses, currentCourse, loadCourses, loadCourse }
})
