import gsap from 'gsap';

type TweenTarget = gsap.TweenTarget;
type TweenVars = gsap.TweenVars;

/**
 * Owns every in-world GSAP animation. Tweens live on a private, paused root timeline that the
 * renderer advances each frame with real elapsed time, so:
 * - game pause freezes effects (the renderer simply stops advancing),
 * - tests can drive time deterministically with `update`,
 * - `killTweensOf` and `destroy` clean up everything tied to an entity or the whole scene.
 *
 * GSAP is for visuals only; it never moves simulation entities.
 */
export class AnimationManager {
  private readonly root = gsap.timeline({ paused: true, autoRemoveChildren: true });
  private destroyed = false;

  get time(): number {
    return this.root.time();
  }

  /** Number of tweens and timelines still running. */
  get activeCount(): number {
    return this.root.getChildren(false, true, true).length;
  }

  to(target: TweenTarget, vars: TweenVars): gsap.core.Timeline {
    return this.root.to(target, vars, this.root.time());
  }

  fromTo(target: TweenTarget, from: TweenVars, to: TweenVars): gsap.core.Timeline {
    return this.root.fromTo(target, from, to, this.root.time());
  }

  /** A child timeline that starts now; use for multi-step effects. */
  timeline(vars?: gsap.TimelineVars): gsap.core.Timeline {
    const child = gsap.timeline(vars);
    this.root.add(child, this.root.time());
    return child;
  }

  /** Stops all animations of the given objects, e.g. when their entity is removed. */
  killTweensOf(...targets: object[]): void {
    for (const target of targets) gsap.killTweensOf(target);
  }

  /** Advances all animations by `dtSeconds` of real time. */
  update(dtSeconds: number): void {
    if (this.destroyed || dtSeconds <= 0) return;
    this.root.time(this.root.time() + dtSeconds);
  }

  destroy(): void {
    this.destroyed = true;
    for (const child of this.root.getChildren(true, true, true)) child.kill();
    this.root.kill();
  }
}
