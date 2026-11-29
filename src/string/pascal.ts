/**
 * Formats the given string in pascal case fashion.
 *
 * @see https://radashi.js.org/reference/string/pascal
 * @example
 * ```ts
 * pascal('hello world') // => 'HelloWorld'
 * pascal('va va boom') // => 'VaVaBoom'
 * pascal('helloWorld') // => 'HelloWorld'
 * ```
 * @version 12.1.0
 */
export function pascal(str: string): string {
  // Match an unmatched separator run as a whole so the engine cannot
  // retry the word match at every position in that run.
  const result = str.replace(
    /[^A-Za-z0-9]+(\w)([A-Z]+)?|[^A-Za-z0-9]+/g,
    (match, firstCharacter, capitalizedLetters) => {
      if (!firstCharacter) {
        return match
      }
      if (capitalizedLetters) {
        return firstCharacter.toUpperCase() + capitalizedLetters.toLowerCase()
      }
      return firstCharacter.toUpperCase()
    },
  )

  return result.charAt(0).toUpperCase() + result.substring(1)
}
