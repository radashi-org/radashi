import * as _ from 'radashi'

describe('set', () => {
  test('deeply clone affected objects', () => {
    const input = {
      a: { b: { c: [1] } },
      d: {},
    }
    const output = _.set(input, 'a.b.c.0', 2)
    expect(output).toEqual({
      a: { b: { c: [2] } },
      d: {},
    })
    expect(output).not.toBe(input)
    expect(output.a).not.toBe(input.a)
    expect(output.a.b).not.toBe(input.a.b)
    expect(output.a.b.c).not.toBe(input.a.b.c)
    // Unaffected objects are returned as is
    expect(output.d).toBe(input.d)
  })

  test('return the initial object for an empty or separator-only path', () => {
    const input = { a: 1 }
    expect(_.set(input, '', 2)).toBe(input)
    expect(_.set(input, '.', 2)).toBe(input)
    expect(_.set(input, '[]', 2)).toBe(input)
    expect(_.set(input, '...', 2)).toBe(input)
  })

  test('return the initial object if nothing changes', () => {
    const input = { a: { b: 1 } }
    const output = _.set(input, 'a.b', 1)
    expect(output).toBe(input)
    expect(output.a).toBe(input.a)
  })

  test('retain a primitive intermediate if nothing changes', () => {
    const input = { a: 'str' }
    expect(_.set(input, 'a.b', undefined)).toBe(input)
    expect(_.set(input, 'a.length', 3)).toBe(input)
  })

  test.each(['str', 5, true, Symbol('value'), 5n])(
    'replace a primitive intermediate (%s) with an object',
    value => {
      const input = { a: value }
      const output = _.set(input, 'a.b', 1)
      expect(output).toStrictEqual({ a: { b: 1 } })
      expect(input).toStrictEqual({ a: value })
    },
  )

  test('replace a primitive array item with an object', () => {
    const input = { b: [1, true] }
    const output = _.set(input, 'b[1].a', 17)
    expect(output).toStrictEqual({ b: [1, { a: 17 }] })
    expect(JSON.stringify(output)).toBe('{"b":[1,{"a":17}]}')
    expect(input).toStrictEqual({ b: [1, true] })
    expect(output.b).not.toBe(input.b)
  })

  test('replace a primitive intermediate with an array for a numeric key', () => {
    const input = { a: 5 }
    const output = _.set(input, 'a[0].b', 1)
    expect(output).toStrictEqual({ a: [{ b: 1 }] })
    expect(input).toStrictEqual({ a: 5 })
  })

  test('set a direct property', () => {
    expect(_.set({ foo: true }, 'foo', false)).toEqual({ foo: false })
    expect(_.set({}, 'foo', 0)).toEqual({ foo: 0 })
    expect(_.set({ foo: 1 }, 'foo', undefined)).toStrictEqual({
      foo: undefined,
    })
  })

  test('set a deep property with object notation', () => {
    expect(_.set({}, 'cards.value', 2)).toEqual({
      cards: { value: 2 },
    })
  })

  test('set a deep property with array notation', () => {
    expect(_.set({}, 'cards.0.value', 2)).toEqual({
      cards: [{ value: 2 }],
    })
  })

  test('set a deep property with sparse array', () => {
    expect(_.set({}, 'cards.2.value', 2)).toEqual({
      // biome-ignore lint/suspicious/noSparseArray:
      cards: [, , { value: 2 }],
    })
  })

  test('set a deep property with nested arrays', () => {
    expect(_.set({}, 'cards.0.0.value', 2)).toEqual({
      cards: [[{ value: 2 }]],
    })
  })

  test('set a deep property with sparse nested arrays', () => {
    expect(_.set({}, 'cards.2.2.value', 2)).toEqual({
      // biome-ignore lint/suspicious/noSparseArray:
      cards: [, , [, , { value: 2 }]],
    })
  })

  test('set a deep property with explicit array notation', () => {
    expect(_.set({}, 'cards.[0].[0].value', 2)).toEqual({
      cards: [[{ value: 2 }]],
    })
  })

  test('set a deep property with explicit sparse array notation', () => {
    expect(_.set({}, 'cards.[1].[1].value', 2)).toEqual({
      // biome-ignore lint/suspicious/noSparseArray:
      cards: [, [, { value: 2 }]],
    })
  })

  test('set a key starting with a number', () => {
    expect(_.set({}, 'cards.0value', 2)).toEqual({
      cards: { '0value': 2 },
    })
    expect(_.set({}, 'cards.1234value', 2)).toEqual({
      cards: { '1234value': 2 },
    })
  })

  test('set ignores undefined values', () => {
    expect(_.set({}, 'foo', undefined)).toEqual({})
  })

  test('prototype pollution is forbidden', () => {
    expect(() => _.set({}, '__proto__.polluted', true)).toThrowError(
      'Unsafe key in path: __proto__',
    )
    expect(() => _.set({}, 'prototype.polluted', true)).toThrowError(
      'Unsafe key in path: prototype',
    )

    // Prototype-less objects don't care:
    let obj = Object.create(null)

    obj = _.set(obj, '__proto__.polluted', true)
    expect(Object.getPrototypeOf(obj)).toBe(null)
    expect(obj.__proto__).toEqual({ polluted: true })

    obj = _.set(obj, 'prototype.polluted', true)
    expect(Object.getPrototypeOf(obj)).toBe(null)
    expect(obj.prototype).toEqual({ polluted: true })
  })

  test('constructor pollution is forbidden', () => {
    expect(() => _.set({}, 'constructor.polluted', true)).toThrowError(
      'Unsafe key in path: constructor',
    )

    // Prototype-less objects don't care:
    let obj = Object.create(null)
    obj = _.set(obj, 'constructor.polluted', true)
    expect(obj.constructor).toEqual({ polluted: true })
  })

  test.each(['__proto__', 'prototype', 'constructor'])(
    'reject an unsafe key (%s) on a primitive intermediate',
    key => {
      expect(() => _.set({ a: 5 }, `a.${key}.polluted`, true)).toThrowError(
        `Unsafe key in path: ${key}`,
      )
    },
  )
})
