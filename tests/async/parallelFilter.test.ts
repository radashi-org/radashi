import * as _ from 'radashi'

describe('parallelFilter', () => {
  test('keeps items whose predicate resolves to a truthy value', async () => {
    const result = await _.parallelFilter(2, _.list(1, 6), async num => {
      await _.sleep(0)
      return num % 2 === 0
    })
    expect(result).toEqual([2, 4, 6])
  })

  test('keeps the original order when predicates settle out of order', async () => {
    vi.useFakeTimers()

    // Earlier items take longer, so they settle last.
    const promise = _.parallelFilter(3, [30, 20, 10], async delay => {
      await _.sleep(delay)
      return true
    })

    await vi.advanceTimersByTimeAsync(30)
    expect(await promise).toEqual([30, 20, 10])

    vi.useRealTimers()
  })

  test('treats truthy and falsy results like Array.prototype.filter', async () => {
    const items = [0, 1, '', 'a', null, {}, undefined, Number.NaN]
    const result = await _.parallelFilter(2, items, async item => item)
    expect(result).toEqual(items.filter(Boolean))
  })

  test('returns a new array and leaves the input untouched', async () => {
    const input = [1, 2, 3]
    const result = await _.parallelFilter(1, input, async () => true)
    expect(result).toEqual([1, 2, 3])
    expect(result).not.toBe(input)
    expect(input).toEqual([1, 2, 3])
  })

  test('returns an empty array for an empty array', async () => {
    const predicate = vi.fn(async () => true)
    expect(await _.parallelFilter(2, [], predicate)).toEqual([])
    expect(predicate).not.toHaveBeenCalled()
  })

  test('respects the concurrency limit', async () => {
    vi.useFakeTimers()

    let numInProgress = 0
    let maxInProgress = 0

    const promise = _.parallelFilter(2, _.list(1, 6), async () => {
      maxInProgress = Math.max(maxInProgress, ++numInProgress)
      await _.sleep(10)
      numInProgress--
      return true
    })

    await vi.advanceTimersByTimeAsync(100)
    await promise

    expect(maxInProgress).toBe(2)

    vi.useRealTimers()
  })

  test('accepts an options object', async () => {
    const result = await _.parallelFilter(
      { limit: 2 },
      _.list(1, 4),
      async num => num > 2,
    )
    expect(result).toEqual([3, 4])
  })

  test('throws an AggregateError after every predicate has settled', async () => {
    const predicate = vi.fn(async (num: number) => {
      if (num % 2 === 1) {
        throw new Error(`bad_${num}`)
      }
      return true
    })

    const [error, result] = await _.try(_.parallelFilter)(
      2,
      _.list(1, 5),
      predicate,
    )

    expect(result).toBeUndefined()
    expect(error).toBeInstanceOf(_.AggregateError)
    expect((error as AggregateError).errors.map(e => e.message)).toEqual([
      'bad_1',
      'bad_3',
      'bad_5',
    ])
    expect(predicate).toHaveBeenCalledTimes(5)
  })

  test('throws when the signal is aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    const predicate = vi.fn(async () => true)
    const [error] = await _.try(_.parallelFilter)(
      { limit: 2, signal: controller.signal },
      _.list(1, 3),
      predicate,
    )

    expect(error).toMatchObject({ name: 'AbortError' })
    expect(predicate).not.toHaveBeenCalled()
  })
})
