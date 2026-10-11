/**
 * Keeps an async loading state visible long enough to avoid a brief flash.
 */
export async function withMinDelay<T>(promise: Promise<T>, minMs = 350): Promise<T> {
  if (import.meta.env.MODE === 'test') return promise

  const [result] = await Promise.all([
    promise,
    new Promise((resolve) => setTimeout(resolve, minMs)),
  ])
  return result
}

export type LatestRequest = {
  signal: AbortSignal
  isCurrent: () => boolean
  release: () => void
}

/** Owns cancellation and stale-response checks for one latest-wins request stream. */
export function createLatestRequestScope() {
  let generation = 0
  let activeController: AbortController | null = null
  let disposed = false

  function cancel() {
    generation += 1
    activeController?.abort()
    activeController = null
  }

  function dispose() {
    if (disposed) return
    disposed = true
    cancel()
  }

  return {
    begin(): LatestRequest | null {
      if (disposed) return null

      activeController?.abort()
      const controller = new AbortController()
      const requestGeneration = ++generation
      activeController = controller

      return {
        signal: controller.signal,
        isCurrent: () => (
          !disposed
          && generation === requestGeneration
          && activeController === controller
          && !controller.signal.aborted
        ),
        release: () => {
          if (activeController === controller) activeController = null
        },
      }
    },
    cancel,
    dispose,
  }
}
