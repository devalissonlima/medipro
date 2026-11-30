/**
 * Bounded circular buffer tracking recently seen IDs for O(1) deduplication
 * without unbounded memory growth.
 */
export class CircularIdBuffer {
  private readonly capacity: number
  private readonly ring: Array<string | undefined>
  private readonly set: Set<string>
  private cursor = 0

  constructor(capacity = 100) {
    this.capacity = Math.max(1, capacity)
    this.ring = new Array<string | undefined>(this.capacity)
    this.set = new Set<string>()
  }

  has(id: string): boolean {
    return this.set.has(id)
  }

  /**
   * Adds an ID to the buffer. Returns `false` if already present (duplicate),
   * or `true` if newly recorded.
   */
  add(id: string): boolean {
    if (this.set.has(id)) {
      return false
    }

    const evicted = this.ring[this.cursor]
    if (evicted !== undefined) {
      this.set.delete(evicted)
    }

    this.ring[this.cursor] = id
    this.set.add(id)
    this.cursor = (this.cursor + 1) % this.capacity
    return true
  }

  clear(): void {
    this.ring.fill(undefined)
    this.set.clear()
    this.cursor = 0
  }
}
