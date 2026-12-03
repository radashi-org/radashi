type ReadonlyArray2D<T> = readonly (readonly T[])[]

/**
 * Create an [n-ary Cartesian product](https://en.wikipedia.org/wiki/Cartesian_product#n-ary_Cartesian_product)
 * from the given arrays.
 *
 * @see https://radashi.js.org/reference/array/cartesianProduct
 * @example
 * ```ts
 * cartesianProduct([
 *   ['red', 'blue'],
 *   ['big', 'small'],
 *   ['fast', 'slow'],
 * ])
 * // [
 * //   ['red', 'big', 'fast'],
 * //   ['red', 'big', 'slow'],
 * //   ['red', 'small', 'fast'],
 * //   ['red', 'small', 'slow'],
 * //   ['blue', 'big', 'fast'],
 * //   ['blue', 'big', 'slow'],
 * //   ['blue', 'small', 'fast'],
 * //   ['blue', 'small', 'slow']
 * // ]
 * ```
 * @version 12.3.0
 */
export function cartesianProduct<const T extends ReadonlyArray2D<any>>(
  ...arrays: [...T]
): Array<{ [K in keyof T]: T[K][number] }>
export function cartesianProduct<T extends ReadonlyArray2D<any>>(
  ...arrays: T
): T[][] {
  let total = 1
  for (const array of arrays) {
    total *= array.length
  }
  const out: any[][] = new Array(total)
  for (let i = 0; i < total; i++) {
    // Decode i into one index per array, last array varying fastest.
    // `| 0` is safe: an output of 2^31 tuples could never be allocated.
    const tuple: any[] = new Array(arrays.length)
    for (let d = arrays.length - 1, k = i; d >= 0; d--) {
      const array = arrays[d]
      tuple[d] = array[k % array.length]
      k = (k / array.length) | 0
    }
    out[i] = tuple
  }
  return out
}
