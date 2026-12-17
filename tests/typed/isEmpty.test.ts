import * as _ from 'radashi'

describe('isEmpty', () => {
  class Data {}
  class Person {
    name = 'ray'
  }
  test('returns true for empty values', () => {
    expect(_.isEmpty(null)).toBeTruthy()
    expect(_.isEmpty(undefined)).toBeTruthy()
    expect(_.isEmpty(new Data())).toBeTruthy()
    expect(_.isEmpty(0)).toBeTruthy()
    expect(_.isEmpty(0n)).toBeTruthy()
    expect(_.isEmpty(true)).toBeTruthy()
    expect(_.isEmpty([])).toBeTruthy()
    expect(_.isEmpty(false)).toBeTruthy()
    expect(_.isEmpty({})).toBeTruthy()
    expect(_.isEmpty('')).toBeTruthy()
    expect(_.isEmpty(String())).toBeTruthy()
    expect(_.isEmpty(new Map())).toBeTruthy()
    expect(_.isEmpty(new Date('invalid value'))).toBeTruthy()
  })
  test('returns false for non-empty values', () => {
    expect(_.isEmpty(new Date())).toBeFalsy()
    expect(_.isEmpty(new Date('2022-09-01T02:19:55.976Z'))).toBeFalsy()
    expect(_.isEmpty(22)).toBeFalsy()
    expect(_.isEmpty(-22)).toBeFalsy()
    expect(_.isEmpty(new Person())).toBeFalsy()
    expect(_.isEmpty({ name: 'x' })).toBeFalsy()
    expect(_.isEmpty('abc')).toBeFalsy()
    expect(_.isEmpty(String('abc'))).toBeFalsy()
    expect(_.isEmpty([1, 2, 3])).toBeFalsy()
    expect(_.isEmpty(function work() {})).toBeFalsy()
    expect(_.isEmpty(() => {})).toBeFalsy()
    expect(_.isEmpty(Symbol(''))).toBeFalsy()
    expect(_.isEmpty(Symbol('hello'))).toBeFalsy()
    const map = new Map()
    map.set('a', 1)
    expect(_.isEmpty(map)).toBeFalsy()
  })

  // These cases behave the same as Lodash's `isEmpty`.
  describe('Lodash parity', () => {
    test('returns true for empty collections', () => {
      expect(_.isEmpty(Number.NaN)).toBe(true)
      expect(_.isEmpty(new Set())).toBe(true)
      expect(_.isEmpty(new WeakMap())).toBe(true)
      expect(_.isEmpty(new WeakSet())).toBe(true)
      expect(_.isEmpty(/x/)).toBe(true)
      expect(_.isEmpty(Buffer.alloc(0))).toBe(true)
      expect(_.isEmpty(new Uint8Array(0))).toBe(true)
      expect(_.isEmpty(Object.create(null))).toBe(true)
      expect(_.isEmpty(Object.assign([], { extra: 1 }))).toBe(true)
    })

    test('returns false for non-empty collections', () => {
      expect(_.isEmpty([0])).toBe(false)
      expect(_.isEmpty([undefined])).toBe(false)
      expect(_.isEmpty({ a: undefined })).toBe(false)
      expect(_.isEmpty(new Set([1]))).toBe(false)
      expect(_.isEmpty(Buffer.alloc(1))).toBe(false)
      expect(_.isEmpty(new Uint8Array(2))).toBe(false)
    })

    test('works with `arguments` objects', () => {
      function getArgs(..._args: unknown[]) {
        // biome-ignore lint/style/noArguments: the test needs an `arguments` object
        return arguments
      }
      expect(_.isEmpty(getArgs())).toBe(true)
      expect(_.isEmpty(getArgs(1, 2))).toBe(false)
    })

    test('ignores inherited enumerable properties', () => {
      function Foo() {}
      Foo.prototype.a = 1
      expect(_.isEmpty(new (Foo as any)())).toBe(true)
    })

    test('works with array-likes that have a `length` of 0', () => {
      function Foo() {}
      Foo.prototype = { length: 0, splice: Array.prototype.splice }
      expect(_.isEmpty(new (Foo as any)())).toBe(true)
    })
  })

  // These cases differ from Lodash's `isEmpty`. See the
  // "Differences from Lodash" section of the `isEmpty` docs.
  describe('differences from Lodash', () => {
    test('non-zero numbers and bigints are not empty', () => {
      expect(_.isEmpty(1)).toBe(false)
      expect(_.isEmpty(-1)).toBe(false)
      expect(_.isEmpty(Number.POSITIVE_INFINITY)).toBe(false)
      expect(_.isEmpty(1n)).toBe(false)
    })

    test('symbols, functions and valid dates are not empty', () => {
      expect(_.isEmpty(Symbol('x'))).toBe(false)
      expect(_.isEmpty(() => {})).toBe(false)
      expect(_.isEmpty(class {})).toBe(false)
      expect(_.isEmpty(new Date())).toBe(false)
      expect(_.isEmpty(new Date(0))).toBe(false)
    })

    test('a numeric `length` or `size` property of 0 means empty', () => {
      expect(_.isEmpty({ length: 0 })).toBe(true)
      expect(_.isEmpty({ size: 0 })).toBe(true)
      expect(_.isEmpty({ length: 0, name: 'x' })).toBe(true)
      expect(_.isEmpty({ size: 0, name: 'x' })).toBe(true)
    })

    test('an inherited `length` other than 0 means not empty', () => {
      function Negative() {}
      Negative.prototype.length = -1
      expect(_.isEmpty(new (Negative as any)())).toBe(false)

      function Huge() {}
      Huge.prototype.length = Number.MAX_SAFE_INTEGER + 1
      expect(_.isEmpty(new (Huge as any)())).toBe(false)
    })
  })
})
