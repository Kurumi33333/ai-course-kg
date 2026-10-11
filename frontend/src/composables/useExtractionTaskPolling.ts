import { extractionApi } from '../api'
import { appConfig } from '../config'
import { isExtractionTaskTerminal } from '../domain/extractionTaskModel'
import type { ExtractionTask } from '../types'

type ExtractionTaskPollingOptions = {
  isCurrentGeneration: (generation: number, courseId: number) => boolean
  isMounted: () => boolean
  onTask: (task: ExtractionTask) => void
  onError: (error: unknown) => void
}

export function useExtractionTaskPolling({
  isCurrentGeneration,
  isMounted,
  onTask,
  onError,
}: ExtractionTaskPollingOptions) {
  const timers = new Map<number, number>()
  const controllers = new Map<number, AbortController>()

  function clear() {
    timers.forEach((timer) => window.clearTimeout(timer))
    timers.clear()
    controllers.forEach((controller) => controller.abort())
    controllers.clear()
  }

  function schedule(taskId: number, courseId: number, generation: number) {
    if (!isCurrentGeneration(generation, courseId)) return
    if (timers.has(taskId) || controllers.has(taskId)) return

    const timer = window.setTimeout(async () => {
      timers.delete(taskId)
      if (!isCurrentGeneration(generation, courseId) || controllers.has(taskId)) return

      const controller = new AbortController()
      controllers.set(taskId, controller)
      let shouldContinue = true

      try {
        const task = await extractionApi.task(taskId, { signal: controller.signal })
        if (!isCurrentGeneration(generation, courseId) || controller.signal.aborted) return

        onTask(task)
        shouldContinue = !isExtractionTaskTerminal(task.status)
      } catch (error) {
        shouldContinue = false
        if (isCurrentGeneration(generation, courseId) && !controller.signal.aborted) onError(error)
      } finally {
        if (controllers.get(taskId) === controller) controllers.delete(taskId)
        if (isMounted() && shouldContinue && isCurrentGeneration(generation, courseId) && !controller.signal.aborted) {
          schedule(taskId, courseId, generation)
        }
      }
    }, appConfig.extractionPollMs)

    timers.set(taskId, timer)
  }

  return { clear, schedule }
}
