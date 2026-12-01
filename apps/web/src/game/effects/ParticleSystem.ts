import { Pool } from './Pool';

/** The subset of a PixiJS Sprite the particle system drives. */
export interface ParticleView {
  x: number;
  y: number;
  alpha: number;
  rotation: number;
  tint: number;
  visible: boolean;
  scale: { set(value: number): void };
}

export interface BurstConfig {
  readonly count: number;
  /** Pixels per second, [min, max]. */
  readonly speed: readonly [number, number];
  /** Seconds, [min, max]. */
  readonly life: readonly [number, number];
  readonly tint: number | readonly number[];
  /** Scale at birth and at death. */
  readonly scale: readonly [number, number];
  /** Pixels per second squared, positive is down. */
  readonly gravity?: number;
  /** Velocity multiplier per second (0..1); 1 means no drag. */
  readonly drag?: number;
  /** Emission direction in radians and spread around it; defaults to a full circle. */
  readonly angle?: number;
  readonly spread?: number;
  /** Random offset from the origin, pixels. */
  readonly jitter?: number;
}

interface Particle {
  view: ParticleView;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  gravity: number;
  drag: number;
  spin: number;
}

/**
 * CPU particles with pooled views. Particles are simple ballistic points updated each frame,
 * which is far cheaper than one GSAP tween per particle.
 */
export class ParticleSystem {
  private readonly active: Particle[] = [];
  private readonly pool: Pool<Particle>;

  constructor(
    createView: () => ParticleView,
    capacity = 400,
    private readonly random: () => number = Math.random,
  ) {
    this.pool = new Pool(
      () => ({
        view: createView(),
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        startScale: 1,
        endScale: 1,
        gravity: 0,
        drag: 1,
        spin: 0,
      }),
      capacity,
    );
  }

  get activeCount(): number {
    return this.active.length;
  }

  /** Emits up to `config.count` particles; fewer if the pool is exhausted. */
  burst(x: number, y: number, config: BurstConfig): number {
    const angle = config.angle ?? 0;
    const spread = config.spread ?? Math.PI * 2;
    const tints = typeof config.tint === 'number' ? [config.tint] : config.tint;
    let emitted = 0;
    for (let i = 0; i < config.count; i++) {
      const p = this.pool.acquire();
      if (!p) break;
      const direction = angle + (this.random() - 0.5) * spread;
      const speed = this.range(config.speed);
      const jitter = config.jitter ?? 0;
      p.vx = Math.cos(direction) * speed;
      p.vy = Math.sin(direction) * speed;
      p.maxLife = this.range(config.life);
      p.life = p.maxLife;
      p.startScale = config.scale[0];
      p.endScale = config.scale[1];
      p.gravity = config.gravity ?? 0;
      p.drag = config.drag ?? 1;
      p.spin = (this.random() - 0.5) * 8;

      const view = p.view;
      view.x = x + (this.random() - 0.5) * 2 * jitter;
      view.y = y + (this.random() - 0.5) * 2 * jitter;
      view.tint = tints[Math.floor(this.random() * tints.length)] ?? 0xffffff;
      view.alpha = 1;
      view.rotation = this.random() * Math.PI * 2;
      view.scale.set(p.startScale);
      view.visible = true;
      this.active.push(p);
      emitted += 1;
    }
    return emitted;
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        p.view.visible = false;
        const last = this.active.pop()!;
        if (i < this.active.length) this.active[i] = last;
        this.pool.release(p);
        continue;
      }
      const dragFactor = p.drag === 1 ? 1 : Math.pow(p.drag, dt);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      const view = p.view;
      view.x += p.vx * dt;
      view.y += p.vy * dt;
      view.rotation += p.spin * dt;
      const t = 1 - p.life / p.maxLife;
      view.scale.set(p.startScale + (p.endScale - p.startScale) * t);
      view.alpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    }
  }

  clear(): void {
    for (const p of this.active) {
      p.view.visible = false;
      this.pool.release(p);
    }
    this.active.length = 0;
  }

  private range([min, max]: readonly [number, number]): number {
    return min + (max - min) * this.random();
  }
}
