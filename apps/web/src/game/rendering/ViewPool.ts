import type { Container } from 'pixi.js';

/**
 * Keeps one display object per live entity id and recycles views of entities that disappear.
 * `sync` is called once per frame; it allocates only when the pool runs dry.
 */
export class ViewPool<V extends Container> {
  private readonly active = new Map<number, V>();
  private readonly seen = new Map<number, number>();
  private readonly free: V[] = [];
  private frame = 0;

  constructor(
    private readonly layer: Container,
    private readonly create: () => V,
  ) {}

  beginFrame(): void {
    this.frame += 1;
  }

  /** Returns the view for `id`, creating or reusing one if needed. */
  acquire(id: number): V {
    let view = this.active.get(id);
    if (!view) {
      view = this.free.pop() ?? this.create();
      view.visible = true;
      this.layer.addChild(view);
      this.active.set(id, view);
    }
    this.seen.set(id, this.frame);
    return view;
  }

  /** Hides and pools views not acquired since `beginFrame`. */
  endFrame(): void {
    for (const [id, view] of this.active) {
      if (this.seen.get(id) === this.frame) continue;
      view.visible = false;
      view.removeFromParent();
      this.active.delete(id);
      this.seen.delete(id);
      this.free.push(view);
    }
  }

  get activeCount(): number {
    return this.active.size;
  }
}
