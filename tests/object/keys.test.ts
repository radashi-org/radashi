import * as _ from 'radashi'

describe('keys', () => {
  test('lists deep paths and preserves empty keys and sparse indices', () => {
    const array = new Array(2)
    array[1] = 1
    let value: object = { '': array }
    const depth = 20_000
    for (let index = 0; index < depth; index++) {
      value = { a: value }
    }

    expect(_.keys(value)).toEqual([`${'a.'.repeat(depth)}.1`])
  })

  test('rejects cycles but traverses shared arrays each time', () => {
    const shared = [1]
    expect(_.keys({ a: shared, b: shared })).toEqual(['a.0', 'b.0'])

    const circular: unknown[] = []
    circular.push(circular)
    expect(() => _.keys(circular)).toThrow(RangeError)
  })

  test('returns correct list of keys', () => {
    const ra = {
      name: 'ra',
      power: 100,
      friend: {
        name: 'loki',
        power: 80,
      },
      enemies: [
        {
          name: 'hathor',
          power: 12,
        },
      ],
    }
    expect(_.keys(ra)).toEqual([
      'name',
      'power',
      'friend.name',
      'friend.power',
      'enemies.0.name',
      'enemies.0.power',
    ])
  })
  test('works with Object.create(null)', () => {
    const object = Object.create(null)
    object.a = 1
    object.b = [2]
    object.c = { d: 3 }
    const result = _.keys(object)
    expect(result).toEqual(['a', 'b.0', 'c.d'])
  })
})
