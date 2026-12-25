import { Semaphore, SemaphorePermit } from 'radashi'

describe('Semaphore', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('basic usage and signatures', async () => {
    const semaphore1 = new Semaphore(1)
    expect(semaphore1).toBeInstanceOf(Semaphore)
    expect(semaphore1.capacity).toBe(1)

    const permit1 = await semaphore1.acquire()
    expect(permit1).toBeInstanceOf(SemaphorePermit)
    expect(permit1.weight).toBe(1)
    permit1.release()

    const semaphore2 = new Semaphore(5)
    const permit2 = await semaphore2.acquire({ weight: 3 })
    expect(permit2.weight).toBe(3)
    permit2.release()
  })

  test('avoid blocking while capacity is above zero', async () => {
    const values: number[] = []
    const semaphore = new Semaphore(2)

    const permit1 = await semaphore.acquire()
    values.push(1)

    const permit2 = await semaphore.acquire()
    values.push(2)

    expect(values).toEqual([1, 2])

    permit1.release()
    permit2.release()
  })

  test('block while capacity is zero', async () => {
    const values: number[] = []
    const semaphore = new Semaphore(2)

    const permit1 = await semaphore.acquire()
    values.push(1)

    await semaphore.acquire()
    values.push(2)

    // Attempt to acquire a third permit, which should block
    semaphore.acquire().then(() => {
      values.push(3)
    })
    await vi.advanceTimersByTimeAsync(0)

    // At this point, both permits are acquired, the third should be blocked
    expect(values).toEqual([1, 2])

    // Release the first permit, allowing the third to be acquired
    permit1.release()
    await vi.advanceTimersByTimeAsync(0) // Allow promise to resolve
    expect(values).toEqual([1, 2, 3])
  })

  test('basic weighted acquisition', async () => {
    const values: number[] = []
    const semaphore = new Semaphore(3) // Increased capacity for weighted tests

    const permit1 = await semaphore.acquire({ weight: 2 })
    values.push(1)

    const acquire2Promise = semaphore.acquire({ weight: 1 }).then(permit => {
      values.push(2)
      return permit
    })

    semaphore.acquire({ weight: 3 }).then(() => {
      values.push(3)
    })

    // Permit 1 acquired (weight 2), capacity is 1.
    // Permit 2 acquired (weight 1), capacity is 0.
    // Permit 3 (weight 3) should be blocked.
    await vi.advanceTimersByTimeAsync(0)
    expect(values).toEqual([1, 2])

    // Release permit 1 (weight 2), capacity becomes 2.
    // Permit 3 (weight 3) should still be blocked.
    permit1.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(values).toEqual([1, 2])

    // Release permit 2 (weight 1), capacity becomes 3.
    // Permit 3 (weight 3) should be acquired.
    const permit2 = await acquire2Promise
    permit2.release()
    await vi.advanceTimersByTimeAsync(0)
    expect(values).toEqual([1, 2, 3])
  })

  test('permit is released only once', async () => {
    const semaphore = new Semaphore(2)
    const permit = await semaphore.acquire({ weight: 2 })

    permit.release()
    expect(semaphore.capacity).toBe(2)

    permit.release() // Releasing again should have no effect
    expect(semaphore.capacity).toBe(2)

    // Verify that another permit can be acquired after the release
    await semaphore.acquire({ weight: 2 })
    expect(semaphore.capacity).toBe(0)
  })

  test('invalid options', async () => {
    expect(() => new Semaphore(0)).toThrowErrorMatchingInlineSnapshot(
      '[Error: maxCapacity must be > 0]',
    )

    const semaphore = new Semaphore(2)
    await expect(
      semaphore.acquire({ weight: 0 }),
    ).rejects.toThrowErrorMatchingInlineSnapshot('[Error: weight must be > 0]')

    await expect(
      semaphore.acquire({ weight: 5 }),
    ).rejects.toThrowErrorMatchingInlineSnapshot(
      '[Error: weight must be ≤ maxCapacity]',
    )
  })

  test('aborting acquire before permit is acquired', async () => {
    const semaphore = new Semaphore(1)
    await semaphore.acquire() // Acquire the only permit
    expect(semaphore.capacity).toBe(0)

    const controller = new AbortController()
    const acquirePromise = semaphore.acquire({ signal: controller.signal })
    expect(semaphore.queueLength).toBe(1)

    // Abort before the permit is available
    controller.abort()

    await expect(acquirePromise).rejects.toThrow('This operation was aborted')
    await expect(acquirePromise).rejects.toHaveProperty('name', 'AbortError')
    expect(semaphore.queueLength).toBe(0)
  })

  test('rejecting semaphore while acquisition requests are pending', async () => {
    const semaphore = new Semaphore(1)
    await semaphore.acquire() // Acquire the only permit
    expect(semaphore.capacity).toBe(0)

    const acquirePromise = semaphore.acquire() // This should block
    expect(semaphore.queueLength).toBe(1)

    const rejectionError = new Error('Semaphore rejected')
    semaphore.reject(rejectionError)

    await expect(acquirePromise).rejects.toBe(rejectionError)
    expect(semaphore.queueLength).toBe(0)

    // Future acquisition requests should also be rejected
    await expect(() => semaphore.acquire()).rejects.toThrow(rejectionError)
  })
})

test('releases all queued requests that fit the returned capacity', async () => {
  const semaphore = new Semaphore(4)
  const held = await semaphore.acquire({ weight: 4 })
  const acquired: SemaphorePermit[] = []
  const requests = [1, 2, 1].map(weight =>
    semaphore.acquire({ weight }).then(permit => acquired.push(permit)),
  )
  held.release()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(acquired.map(permit => permit.weight)).toEqual([1, 2, 1])
  expect(semaphore.capacity).toBe(0)
  expect(semaphore.queueLength).toBe(0)
  await Promise.all(requests)
  acquired.forEach(permit => permit.release())
  expect(semaphore.capacity).toBe(4)
})

test('stops draining when the next queued request does not fit', async () => {
  const semaphore = new Semaphore(4)
  const first = await semaphore.acquire({ weight: 3 })
  const second = await semaphore.acquire()
  const acquired: SemaphorePermit[] = []
  const requests = [1, 3].map(weight =>
    semaphore.acquire({ weight }).then(permit => acquired.push(permit)),
  )
  first.release()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(acquired.map(permit => permit.weight)).toEqual([1])
  expect(semaphore.capacity).toBe(2)
  expect(semaphore.queueLength).toBe(1)
  second.release()
  await Promise.all(requests)
  expect(acquired.map(permit => permit.weight)).toEqual([1, 3])
  acquired.forEach(permit => permit.release())
  expect(semaphore.capacity).toBe(4)
})

test('rejects an already aborted signal without consuming capacity', async () => {
  const semaphore = new Semaphore(2)
  const controller = new AbortController()
  const reason = new Error('cancelled')
  controller.abort(reason)
  await expect(semaphore.acquire({ signal: controller.signal })).rejects.toBe(
    reason,
  )
  expect(semaphore.capacity).toBe(2)
  expect(semaphore.queueLength).toBe(0)
})

test('does not queue an already aborted acquisition when capacity is exhausted', async () => {
  const semaphore = new Semaphore(1)
  const held = await semaphore.acquire()
  const controller = new AbortController()
  controller.abort('cancelled')
  const rejected = vi.fn()
  const fulfilled = vi.fn()
  const pending = semaphore
    .acquire({ signal: controller.signal })
    .then(fulfilled, rejected)
  try {
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(rejected).toHaveBeenCalledWith('cancelled')
    expect(fulfilled).not.toHaveBeenCalled()
    expect(semaphore.queueLength).toBe(0)
  } finally {
    held.release()
    await pending
  }
})

test('does not retain an abort listener for an immediately acquired permit', async () => {
  const semaphore = new Semaphore(1)
  const controller = new AbortController()
  const add = vi.spyOn(controller.signal, 'addEventListener')
  const permit = await semaphore.acquire({ signal: controller.signal })
  expect(add).not.toHaveBeenCalled()
  controller.abort()
  expect(semaphore.capacity).toBe(0)
  permit.release()
  expect(semaphore.capacity).toBe(1)
})

test('removes the abort listener after a queued acquisition succeeds', async () => {
  const semaphore = new Semaphore(1)
  const held = await semaphore.acquire()
  const controller = new AbortController()
  const remove = vi.spyOn(controller.signal, 'removeEventListener')
  const pending = semaphore.acquire({ signal: controller.signal })
  held.release()
  const permit = await pending
  expect(remove).toHaveBeenCalledOnce()
  controller.abort()
  expect(semaphore.capacity).toBe(0)
  permit.release()
})

test('drains queued requests that fit after the head request is aborted', async () => {
  const semaphore = new Semaphore(4)
  const first = await semaphore.acquire({ weight: 2 })
  const second = await semaphore.acquire({ weight: 2 })
  const controller = new AbortController()
  const reason = new Error('head aborted')
  const blocked = semaphore.acquire({ weight: 3, signal: controller.signal })
  const acquired: SemaphorePermit[] = []
  const queued = [1, 1, 1].map(weight =>
    semaphore.acquire({ weight }).then(permit => acquired.push(permit)),
  )
  first.release()
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(acquired).toEqual([])
  expect(semaphore.capacity).toBe(2)
  expect(semaphore.queueLength).toBe(4)

  controller.abort(reason)
  await expect(blocked).rejects.toBe(reason)
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(acquired.map(permit => permit.weight)).toEqual([1, 1])
  expect(semaphore.capacity).toBe(0)
  expect(semaphore.queueLength).toBe(1)

  second.release()
  await Promise.all(queued)
  expect(acquired.map(permit => permit.weight)).toEqual([1, 1, 1])
  acquired.forEach(permit => permit.release())
  expect(semaphore.capacity).toBe(4)
})

test('skips other queued requests sharing an aborted signal when draining', async () => {
  const semaphore = new Semaphore(4)
  const first = await semaphore.acquire({ weight: 2 })
  const second = await semaphore.acquire({ weight: 2 })
  const controller = new AbortController()
  const reason = new Error('shared abort')
  const blocked = semaphore.acquire({ weight: 3, signal: controller.signal })
  const alsoAborted = semaphore.acquire({
    weight: 2,
    signal: controller.signal,
  })
  const healthyController = new AbortController()
  const healthy = semaphore.acquire({
    weight: 2,
    signal: healthyController.signal,
  })
  first.release()

  controller.abort(reason)
  await expect(blocked).rejects.toBe(reason)
  await expect(alsoAborted).rejects.toBe(reason)
  const healthyPermit = await healthy
  expect(healthyPermit.weight).toBe(2)
  expect(semaphore.capacity).toBe(0)
  expect(semaphore.queueLength).toBe(0)

  healthyPermit.release()
  second.release()
  expect(semaphore.capacity).toBe(4)
})

test('does not bypass the head request when a later queued request is aborted', async () => {
  const semaphore = new Semaphore(4)
  const first = await semaphore.acquire({ weight: 2 })
  const second = await semaphore.acquire({ weight: 2 })
  const headController = new AbortController()
  const middleController = new AbortController()
  const head = semaphore.acquire({ weight: 3, signal: headController.signal })
  const middle = semaphore.acquire({
    weight: 2,
    signal: middleController.signal,
  })
  const tail = semaphore.acquire({ weight: 1 })
  first.release()

  middleController.abort('middle aborted')
  await expect(middle).rejects.toBe('middle aborted')
  expect(semaphore.capacity).toBe(2)
  expect(semaphore.queueLength).toBe(2)

  second.release()
  const [headPermit, tailPermit] = await Promise.all([head, tail])
  expect(headPermit.weight).toBe(3)
  expect(tailPermit.weight).toBe(1)
  headPermit.release()
  tailPermit.release()
  expect(semaphore.capacity).toBe(4)
})
