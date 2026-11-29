type Entry = [key: string | number, value: unknown]

export function visitLeaves(
  root: object,
  children: (value: unknown) => Iterable<Entry> | undefined,
  visit: (value: unknown, path: readonly (string | number)[]) => void,
): void {
  const path: (string | number)[] = []
  const stack: { value: unknown; entries: Iterator<Entry> }[] = []
  const ancestors = new Set<unknown>()

  const descend = (value: unknown) => {
    if (ancestors.has(value)) {
      throw new RangeError('Cannot traverse a circular reference')
    }
    const entries = children(value)
    if (entries) {
      ancestors.add(value)
      stack.push({ value, entries: entries[Symbol.iterator]() })
    } else {
      visit(value, path)
    }
  }

  descend(root)
  while (stack.length > 0) {
    // Keep one path segment per ancestor and resume each parent in order.
    path.length = stack.length - 1
    const frame = stack[stack.length - 1]
    const entry = frame.entries.next()
    if (entry.done) {
      ancestors.delete(frame.value)
      stack.pop()
    } else {
      const [key, value] = entry.value
      path.push(key)
      descend(value)
    }
  }
}
