import { type ParallelOptions, parallel } from 'radashi'

/**
 * Filter an array with an async predicate, running up to `limit`
 * predicate calls at a time. Items are returned in their original
 * order. An item is kept if its predicate resolves to a truthy value.
 *
 * Like `parallel`, errors thrown by the predicate are collected and
 * rethrown in an `AggregateError` once every call has settled, and
 * the operation can be interrupted with an `AbortSignal`.
 *
 * @see https://radashi.js.org/reference/async/parallelFilter
 * @example
 * ```ts
 * // Keep only the users that exist, checking 3 at a time.
 * const existing = await parallelFilter(3, userIds, async userId => {
 *   return await db.users.exists(userId)
 * })
 * ```
 * @version 13.2.0
 */
export async function parallelFilter<T>(
  options: ParallelOptions | number,
  array: readonly T[],
  predicate: (item: T) => Promise<unknown>,
): Promise<T[]> {
  const keep = await parallel(options, array, predicate)
  return array.filter((_, index) => keep[index])
}
