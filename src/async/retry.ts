import { sleep, tryit } from 'radashi'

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
 * Calls the given function until it succeeds, up to `times` attempts in total
 * (default: `3`), including the first call.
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
    const [err, result] = (await tryit(func)((err: any) => {
      throw { _exited: err }
    })) as [any, TResponse]
    signal?.throwIfAborted()
    if (!err) {
      return result
    }
    if (Object.prototype.hasOwnProperty.call(err, '_exited')) {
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
