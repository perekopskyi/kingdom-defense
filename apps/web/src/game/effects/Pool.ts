/**
 * Fixed-capacity object pool. `acquire` returns null when the cap is reached,
 * so effects degrade gracefully under load instead of allocating without bound.
 */
export class Pool<T> {
  private readonly free: T[] = [];
  private created = 0;

  constructor(
    private readonly create: () => T,
    readonly capacity: number,
  ) {}

  /** Objects currently handed out. */
  get inUse(): number {
    return this.created - this.free.length;
  }

  get size(): number {
    return this.created;
  }

  acquire(): T | null {
    const item = this.free.pop();
    if (item !== undefined) return item;
    if (this.created >= this.capacity) return null;
    this.created += 1;
    return this.create();
  }

  release(item: T): void {
    this.free.push(item);
  }
}
