import * as _ from 'radashi'

describe('isEqual', () => {
  class Person {
    name: string
    friends: Person[] = []
    self?: Person
    constructor(name: string) {
      this.name = name
    }
  }
  const jake = new Person('jake')
  jake.self = jake
  jake.friends = [jake, jake]
  const symbolKey = Symbol('symKey')
  const complex = {
    num: 0,
    str: '',
    boolean: true,
    unf: void 0,
    nul: null,
    obj: { name: 'object', id: 1, children: [0, 1, 2] },
    arr: [0, 1, 2],
    func() {
      return true
    },
    loop: null as any,
    person: jake,
    date: new Date(0),
    reg: /\/regexp\/ig/,
    [symbolKey]: 'symbol',
  }
  complex.loop = complex
  test('returns true for equal things', () => {
    expect(_.isEqual(0, 0)).toBeTruthy()
    expect(_.isEqual('a', 'a')).toBeTruthy()
    const hello = Symbol('hello')
    expect(_.isEqual(hello, hello)).toBeTruthy()
    expect(_.isEqual({}, {})).toBeTruthy()
    expect(_.isEqual(true, true)).toBeTruthy()
    expect(_.isEqual(new RegExp(/a*s/), new RegExp(/a*s/))).toBeTruthy()
    const now = new Date()
    expect(_.isEqual(now, now)).toBeTruthy()
    expect(_.isEqual([], [])).toBeTruthy()
    expect(_.isEqual(complex, { ...complex })).toBeTruthy()
    expect(
      _.isEqual([complex, complex], [{ ...complex }, { ...complex }]),
    ).toBeTruthy()
    expect(
      _.isEqual(
        new Map([
          [1, 'one'],
          [2, 'two'],
          [3, 'three'],
        ]),
        new Map([
          [3, 'three'],
          [2, 'two'],
          [1, 'one'],
        ]),
      ),
    ).toBeTruthy()
    expect(_.isEqual(new Set([1, 2, 3]), new Set([3, 2, 1]))).toBeTruthy()
  })
  test('returns false for non-equal things', () => {
    expect(_.isEqual(0, 1)).toBeFalsy()
    expect(_.isEqual('a', 'b')).toBeFalsy()
    expect(_.isEqual(new RegExp(/^http:/), new RegExp(/https/))).toBeFalsy()
    expect(_.isEqual(Symbol('hello'), Symbol('goodbye'))).toBeFalsy()
    expect(_.isEqual({ z: 23 }, { a: 1 })).toBeFalsy()
    expect(_.isEqual(true, false)).toBeFalsy()
    expect(
      _.isEqual(new Date(), new Date('2022-09-01T03:25:12.750Z')),
    ).toBeFalsy()
    expect(_.isEqual([], [1])).toBeFalsy()
    expect(_.isEqual(complex, { ...complex, num: 222 })).toBeFalsy()
    expect(_.isEqual([complex], [{ ...complex, num: 222 }])).toBeFalsy()
  })
  test('compares the contents of maps', () => {
    expect(_.isEqual(new Map([[1, 2]]), new Map([[1, 3]]))).toBeFalsy()
    expect(_.isEqual(new Map([[1, 2]]), new Map([[3, 2]]))).toBeFalsy()
    expect(_.isEqual(new Map(), new Map([[1, 2]]))).toBeFalsy()
    expect(
      _.isEqual(new Map([[1, undefined]]), new Map([[2, undefined]])),
    ).toBeFalsy()
    expect(
      _.isEqual(new Map([[1, { a: [2] }]]), new Map([[1, { a: [2] }]])),
    ).toBeTruthy()
    expect(
      _.isEqual(new Map([[1, { a: [2] }]]), new Map([[1, { a: [3] }]])),
    ).toBeFalsy()
  })
  test('compares the contents of sets', () => {
    expect(_.isEqual(new Set([1]), new Set([2]))).toBeFalsy()
    expect(_.isEqual(new Set(), new Set([1]))).toBeFalsy()
    expect(_.isEqual(new Set([{ a: 1 }]), new Set([{ a: 1 }]))).toBeFalsy()
  })
  test('compares own properties of maps and sets', () => {
    expect(_.isEqual(Object.assign(new Map(), { a: 1 }), new Map())).toBeFalsy()
    expect(_.isEqual(Object.assign(new Set(), { a: 1 }), new Set())).toBeFalsy()
  })
  test('returns false for different built-in types', () => {
    expect(_.isEqual<object>(new Map(), new Date(0))).toBeFalsy()
    expect(_.isEqual<object>(new Map(), new Set())).toBeFalsy()
    expect(_.isEqual<object>(new Date(0), {})).toBeFalsy()
    expect(_.isEqual<object>({}, new Set())).toBeFalsy()
  })
})
