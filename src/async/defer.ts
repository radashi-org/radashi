/**
 * Useful when for script like things where cleanup should be done on
 * fail or success no matter.
 *
 * You can call defer many times to register many deferred functions
 * that will all be called when the function exits in any state.
 *
 * @see https://radashi.js.org/reference/async/defer
 * @example
 * ```ts
 * const result = await defer(async (defer) => {
 *   const fileHandle = await openFile('path/to/file')
 *   defer(() => fileHandle.close())
 *
 *   // Perform operations on the file
 *   return processFile(fileHandle)
 * })
 * ```
 * @version 12.1.0
 */
export async function defer<TResponse>(
  func: (
    register: (
      fn: (error?: any) => any,
      options?: { rethrow?: boolean },
    ) => void,
  ) => Promise<TResponse>,
): Promise<TResponse> {
  const callbacks: {
    fn: (error?: any) => any
    rethrow: boolean
  }[] = []
  const register = (
    fn: (error?: any) => any,
    options?: { rethrow?: boolean },
  ) =>
    callbacks.push({
      fn,
      rethrow: options?.rethrow ?? false,
    })
  let failed = false
  let err: any
  let response!: TResponse
  try {
    response = await func(register)
  } catch (error) {
    failed = true
    err = error
  }
  for (const { fn, rethrow } of callbacks) {
    try {
      await fn(err)
    } catch (rethrown) {
      if (rethrow) {
        throw rethrown
      }
    }
  }
  if (failed) {
    throw err
  }
  return response
}
