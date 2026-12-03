const DEBURR_MAP: Record<number, string> = {
  198: 'Ae', // Æ
  208: 'D', // Ð
  216: 'O', // Ø
  222: 'Th', // Þ
  223: 'ss', // ß
  230: 'ae', // æ
  240: 'd', // ð
  248: 'o', // ø
  254: 'th', // þ
  272: 'D', // Đ
  273: 'd', // đ
  294: 'H', // Ħ
  295: 'h', // ħ
  305: 'i', // ı
  306: 'IJ', // Ĳ
  307: 'ij', // ĳ
  312: 'k', // ĸ
  319: 'L', // Ŀ
  320: 'l', // ŀ
  321: 'L', // Ł
  322: 'l', // ł
  329: "'n", // ŉ
  330: 'N', // Ŋ
  331: 'n', // ŋ
  338: 'Oe', // Œ
  339: 'oe', // œ
  358: 'T', // Ŧ
  359: 't', // ŧ
  383: 's', // ſ
}

/**
 * Removes accents and converts extended Latin ligatures to basic Latin text.
 *
 * @see https://radashi.js.org/reference/string/deburr
 * @example
 * ```ts
 * deburr('déjà vu') // => 'deja vu'
 * deburr('Ærøskøbing') // => 'Aeroskobing'
 * ```
 * @version 12.8.0
 */
export function deburr(input: string): string {
  let start = 0
  for (; start < input.length; start++) {
    if (input.charCodeAt(start) >= 0xc0) {
      break
    }
  }
  if (start === input.length) {
    return input
  }

  const chars = input.normalize('NFD')
  let result = ''
  let lastIndex = 0

  for (let index = start; index < chars.length; index++) {
    const code = chars.charCodeAt(index)
    if (code < 0xc6) {
      continue
    }
    if (code <= 0x017f) {
      const replacement = DEBURR_MAP[code]
      if (replacement !== undefined) {
        result += chars.slice(lastIndex, index) + replacement
        lastIndex = index + 1
      }
    } else if (
      (code >= 0x0300 && code <= 0x036f) ||
      (code >= 0xfe20 && code <= 0xfe23)
    ) {
      result += chars.slice(lastIndex, index)
      lastIndex = index + 1
    }
  }

  return lastIndex === 0 ? chars : result + chars.slice(lastIndex)
}
