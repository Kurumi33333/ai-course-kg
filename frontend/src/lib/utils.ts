import type { ClassValue } from 'clsx'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Ensures a minimum duration for an async operation (e.g. 350ms) to prevent jarring 5ms flickers
 * and allow skeleton loading animations to naturally and clearly display.
 */
export async function withMinDelay<T>(promise: Promise<T>, minMs = 350): Promise<T> {
  if (import.meta.env.MODE === 'test') {
    return promise
  }
  const [result] = await Promise.all([
    promise,
    new Promise((resolve) => setTimeout(resolve, minMs)),
  ])
  return result
}

