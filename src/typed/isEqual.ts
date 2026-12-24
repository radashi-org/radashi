/**
 * Return true if the given values are equal.
 *
 * To determine equality, `Object.is()` is used first. If it returns
 * false, we do the following special checks:
 * - `Date` and `Date` with the same time
 * - `RegExp` and `RegExp` with the same pattern/flags
 * - `Map` and `Map` with the same keys and equal values (recursive)
 * - `Set` and `Set` with the same items (compared like `Set#has`)
 * - object with the same keys and values (recursive)
 *
 * Objects with different `Object.prototype.toString` tags, such as a
 * `Map` and a `Set`, are never equal.
 *
 * @see https://radashi.js.org/reference/typed/isEqual
 * @example
 * ```ts
 * isEqual(0, 0) // => true
 * isEqual(0, 1) // => false
 * ```
 * @version 12.1.0
 */
export function isEqual<TType>(x: TType, y: TType): boolean {
  if (Object.is(x, y)) {
    return true
  }
  if (x instanceof Date && y instanceof Date) {
    return x.getTime() === y.getTime()
  }
  if (x instanceof RegExp && y instanceof RegExp) {
    return x.toString() === y.toString()
  }
  if (
    typeof x !== 'object' ||
    x === null ||
    typeof y !== 'object' ||
    y === null
  ) {
    return false
  }
  // Different kinds of object are never equal, e.g. a Map and a Date.
  if (Object.prototype.toString.call(x) !== Object.prototype.toString.call(y)) {
    return false
  }
  // Map and Set contents are not own properties, so compare them here. Own
  // properties are still compared below.
  if (x instanceof Map && y instanceof Map) {
    if (x.size !== y.size) {
      return false
    }
    for (const [key, value] of x) {
      if (!y.has(key) || !isEqual(value, y.get(key))) {
        return false
      }
    }
  }
  if (x instanceof Set && y instanceof Set) {
    if (x.size !== y.size) {
      return false
    }
    for (const item of x) {
      if (!y.has(item)) {
        return false
      }
    }
  }
  const keysX = Reflect.ownKeys(x as unknown as object) as (keyof typeof x)[]
  const keysY = Reflect.ownKeys(y as unknown as object)
  if (keysX.length !== keysY.length) {
    return false
  }
  for (let i = 0; i < keysX.length; i++) {
    if (!Reflect.has(y as unknown as object, keysX[i])) {
      return false
    }
    if (!isEqual(x[keysX[i]], y[keysX[i]])) {
      return false
    }
  }
  return true
}
