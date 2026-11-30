// cSpell:ignore backoffs

import * as _ from 'radashi'
import type { RetryOptions } from 'radashi'

const cast = <T = RetryOptions>(value: any): T => value

describe('retry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  test('returns result of given function', async () => {
    const result = await _.retry(cast(null), async _bail => {
      return 'hello'
    })
    expect(result).toBe('hello')
  })
  test('simple + quick + happy path', async () => {
    const result = await _.retry(cast(null), async () => {
      return 'hello'
    })
    expect(result).toBe('hello')
  })
  test('retries on failure', async () => {
    let failedOnce = false
    const result = await _.retry(cast(null), async _bail => {
      if (!failedOnce) {
        failedOnce = true
        throw 'Failing for test'
      }
      return 'hello'
    })
    expect(result).toBe('hello')
  })
  test('quits on bail', async () => {
    try {
      await _.retry({}, async bail => {
        bail('i quit')
      })
    } catch (err) {
      expect(err).toBe('i quit')
      return
    }
    expect.fail('error should have been thrown')
  })
  test('quits after max retries', async () => {
    try {
      await _.retry({}, async () => {
        throw 'quit again'
      })
    } catch (err) {
      expect(err).toBe('quit again')
      return
    }
    expect.fail('error should have been thrown')
  })
  test('quits after max retries without delay', async () => {
    try {
      const func = async () => {
        throw 'quit again'
      }
      await _.retry({ times: 3 }, func)
    } catch (err) {
      expect(err).toBe('quit again')
      return
    }
    expect.fail('error should have been thrown')
  })
  test('quits after max retries with delay', async () => {
    try {
      const func = async () => {
        throw 'quit again'
      }
      const promise = _.retry({ delay: 1000, times: 2 }, func)
      vi.advanceTimersByTimeAsync(1000)
      await promise
    } catch (err) {
      expect(err).toBe('quit again')
      return
    }
    expect.fail('error should have been thrown')
  })
  test('uses backoff between retries', async () => {
    let count = 0
    let backoffs = 0
    const start = Date.now()
    const promise = _.retry(
      {
        times: 3,
        backoff: i => {
          backoffs += i ** 10
          return i ** 10
        },
      },
      async () => {
        count++
        if (count < 3) {
          throw 'error'
        }
      },
    )
    // Two async advances for the first two async attempts, each of which are
    // followed by sleeps
    vi.advanceTimersToNextTimerAsync()
    vi.advanceTimersToNextTimerAsync()
    await promise

    const diff = Date.now() - start
    expect(count).toBe(3)
    // Time taken should at least be the
    // total ms backed off. Using exponential
    // backoff (above) 3 times (passing on
    // the third try) that is:
    //   - 1**10 + 2**10 = 1025
    // The performance typically comes in 1
    // or 2 milliseconds after.
    expect(diff).toBeGreaterThanOrEqual(backoffs)
  })
  test('aborts the retry operation when signal is aborted', async () => {
    try {
      const abortController = new AbortController()
      let attempt = 0
      await _.retry({ signal: abortController.signal }, async () => {
        attempt++
        if (attempt === 2) {
          abortController.abort()
        }
        throw 'quit again'
      })
    } catch (err) {
      expect(err).toBeInstanceOf(Error)
      expect((err as Error).message).toBe('This operation was aborted')
      return
    }

    expect.fail('error should have been thrown')
  })
  test.each([undefined, null, false, 0, ''])(
    'stops immediately when exiting with %s',
    async reason => {
      let attempts = 0
      const pending = _.retry({ times: 3 }, async exit => {
        attempts++
        exit(reason)
      })
      await expect(pending).rejects.toBe(reason)
      expect(attempts).toBe(1)
    },
  )

  test.each([undefined, null, false, 0, ''])(
    'retries and then rejects with falsy error %s',
    async error => {
      const operation = vi.fn(async () => {
        throw error
      })
      await expect(_.retry({ times: 3 }, operation)).rejects.toBe(error)
      expect(operation).toHaveBeenCalledTimes(3)
    },
  )

  test('does not start an attempt with an already aborted signal', async () => {
    const controller = new AbortController()
    const reason = new Error('cancelled')
    controller.abort(reason)
    const operation = vi.fn(async () => 'unexpected')
    await expect(
      _.retry({ signal: controller.signal }, operation),
    ).rejects.toBe(reason)
    expect(operation).not.toHaveBeenCalled()
  })

  test('does not start another attempt after cancellation during the delay', async () => {
    const controller = new AbortController()
    const reason = new Error('cancelled during delay')
    const operation = vi.fn(async () => {
      throw new Error('retry me')
    })
    const pending = _.retry(
      { signal: controller.signal, delay: 100, times: 3 },
      operation,
    )
    const rejected = expect(pending).rejects.toBe(reason)
    await vi.advanceTimersByTimeAsync(0)
    controller.abort(reason)
    await vi.advanceTimersByTimeAsync(100)
    await rejected
    expect(operation).toHaveBeenCalledTimes(1)
  })
})
