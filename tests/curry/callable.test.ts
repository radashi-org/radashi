import * as _ from 'radashi'

describe('callable', () => {
  test('makes object callable', async () => {
    const request = {
      source: 'client',
      body: 'ford',
      doors: 2,
    }

    const call = _.callable(request, self => (id: string) => ({
      ...self,
      id,
    }))

    expect(call.source).toBe('client')
    expect(call.body).toBe('ford')
    expect(call.doors).toBe(2)
    const s = call('23')
    expect(s.doors).toBe(2)
    expect(s.id).toBe('23')

    call.doors = 4
    expect(call.doors).toBe(4)
    const x = call('9')
    expect(x.doors).toBe(4)
    expect(x.id).toBe('9')
  })

  test('object has properties named like built-in function properties', () => {
    const car = { name: 'ford', length: 4, caller: 'client', arguments: [1] }
    const call = _.callable(car, self => () => self)

    expect({ ...call }).toEqual(car)
    expect(call()).toEqual(car)

    call.name = 'kia'
    expect(call.name).toBe('kia')
    expect(call().name).toBe('kia')
  })
})
