import { sleep } from 'radashi'

type AbortSignal = {
  throwIfAborted(): void
}

export type RetryOptions = {
  times?: number
  delay?: number | null
  backoff?: (count: number) => number
  signal?: AbortSignal
}

/**
 * Retries the given function the specified number of times.
 *
 * @see https://radashi.js.org/reference/async/retry
 * @example
 * ```ts
 * const abortController = new AbortController();
 * const result = await retry({ times: 3, delay: 1000, signal: abortController.signal }, async () => {
 *   return await fetch('https://example.com')
 * })
 * // To abort the operation:
 * // abortController.abort()
 * ```
 * @version 12.1.0
 */
export async function retry<TResponse>(
  options: RetryOptions,
  func: (exit: (err: any) => void) => Promise<TResponse>,
): Promise<TResponse> {
  const times = options?.times ?? 3
  const delay = options?.delay
  const backoff = options?.backoff ?? null
  const signal = options?.signal

  let i = 0
  while (true) {
    signal?.throwIfAborted()
    let failed = false
    let err: any
    let result!: TResponse
    try {
      result = await func((err: any) => {
        throw { _exited: err }
      })
    } catch (error) {
      failed = true
      err = error
    }
    signal?.throwIfAborted()
    if (!failed) {
      return result
    }
    if (err != null && Object.prototype.hasOwnProperty.call(err, '_exited')) {
      throw err._exited
    }
    if (++i >= times) {
      throw err
    }
    if (delay) {
      await sleep(delay)
    }
    if (backoff) {
      await sleep(backoff(i))
    }
  }
}
