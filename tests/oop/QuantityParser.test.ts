import * as _ from 'radashi'

describe('QuantityParser', () => {
  test('parse a custom quantity', () => {
    const parser = new _.QuantityParser({
      units: {
        penny: 1,
        nickel: 5,
      },
      short: {
        p: 'penny',
        n: 'nickel',
      },
    })

    expect(parser.parse('1 penny')).toBe(1)
    expect(parser.parse('2 pennys')).toBe(2)

    expect(parser.parse('1 nickel')).toBe(5)
    expect(parser.parse('2 nickels')).toBe(10)

    expect(parser.parse('1p')).toBe(1)
    expect(parser.parse('2n')).toBe(10)
  })

  test('parse plural units for zero and fractional quantities', () => {
    const parser = new _.QuantityParser({ units: { kilogram: 1000 } })

    expect(parser.parse('0 kilograms')).toBe(0)
    expect(parser.parse('0.5 kilograms')).toBe(500)
    expect(parser.parse('-0.5 kilograms')).toBe(-500)
  })

  test('preserve configured unit names ending in s', () => {
    const parser = new _.QuantityParser({
      units: { celsius: 1 },
      short: { C: 'celsius' },
    })

    expect(parser.parse('1 celsius')).toBe(1)
    // The string type only permits the singular unit with a count of 1.
    expect(parser.parse('2 celsius' as any)).toBe(2)
    expect(parser.parse('0.5C')).toBe(0.5)
    expect(parser.parse('2C')).toBe(2)
  })

  test('bad input', () => {
    const parser = new _.QuantityParser({
      units: {
        penny: 1,
      },
    })

    expect(() =>
      parser.parse('foo bar' as any),
    ).toThrowErrorMatchingInlineSnapshot(
      '[Error: Invalid quantity, cannot parse: foo bar]',
    )

    expect(() =>
      parser.parse('1 yen' as any),
    ).toThrowErrorMatchingInlineSnapshot(
      '[Error: Invalid unit: yen, makes sure it is one of: penny]',
    )
  })

  test('reports a quantity without a unit as invalid', () => {
    const parser = new _.QuantityParser({ units: { penny: 1 } })

    expect(() => parser.parse('5' as any)).toThrow(
      'Invalid quantity, cannot parse: 5',
    )
    expect(() => parser.parse('5 ' as any)).toThrow(
      'Invalid quantity, cannot parse: 5 ',
    )
  })
})

test('parseQuantity', () => {
  expect(
    _.parseQuantity('3 miles', {
      units: {
        mile: 1,
      },
    }),
  ).toBe(3)
})
