import { isArray, isPlainObject } from 'radashi'
import { visitLeaves } from './visitLeaves.ts'

/**
 * Get a string list of all key names that exist in an object (deep).
 *
 * @see https://radashi.js.org/reference/object/keys
 * @example
 * ```ts
 * keys({ name: 'ra' }) // ['name']
 *
 * keys({ name: 'ra', children: [{ name: 'hathor' }] })
 * // ['name', 'children.0.name']
 * ```
 * @version 12.1.0
 */
export function keys(value: object): string[] {
  const keys: string[] = []
  visitLeaves(
    value,
    current =>
      isPlainObject(current)
        ? Object.entries(current)
        : isArray(current)
          ? arrayEntries(current)
          : undefined,
    (_, path) => keys.push(path.join('.')),
  )
  return keys
}

function arrayEntries(array: readonly unknown[]): Iterable<[number, unknown]> {
  const forEach = array.forEach
  if (forEach !== Array.prototype.forEach) {
    // Honor overrides that choose which entries to visit or in what order.
    const entries: [number, unknown][] = []
    forEach.call(array, (value, index) => {
      entries.push([index, value])
    })
    return entries
  }
  return sparseEntries(array)
}

function* sparseEntries(
  array: readonly unknown[],
): Iterable<[number, unknown]> {
  // Preserve forEach's length snapshot and skip holes as we resume the array.
  const length = array.length
  for (let index = 0; index < length; index++) {
    if (index in array) {
      yield [index, array[index]]
    }
  }
}
