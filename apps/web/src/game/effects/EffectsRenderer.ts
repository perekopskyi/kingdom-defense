import { BitmapText, Container, Sprite, type Texture } from 'pixi.js';
import { ENEMY_ART, type AnimationKey } from '../art/animations';
import { PIXEL_SCALE } from '../art/palette';
import type { World } from '../core/World';
import type { MapSystem } from '../systems/MapSystem';
import type { AnimationManager } from '../animations/AnimationManager';
import type { TextureManager } from '../rendering/TextureManager';
import { RING_RADIUS } from '../rendering/TextureManager';
import { muzzleLift } from '../rendering/muzzle';
import type { SceneManager } from '../rendering/SceneManager';
import type { EntityRenderer, TowerView } from '../rendering/EntityRenderer';
import type { Position } from '../components/Position';
import { ParticleSystem } from './ParticleSystem';
import { Pool } from './Pool';
import {
  BASE_HIT,
  BUILD_DUST,
  COINS,
  EXPLOSION,
  IMPACT,
  POISON_BUBBLES,
  SMOKE,
  TRAIL,
  UPGRADE_SPARKLE,
  deathBurst,
} from './particlePresets';

const DAMAGE_STYLE = {
  fontFamily: "'Pixelify Sans', system-ui, sans-serif",
  fontSize: 18,
  fontWeight: '700',
  fill: 0xffffff,
  stroke: { color: 0x1a1a1a, width: 4 },
} as const;

/** How long each frame of a boss's castle strike stays on screen. */
const STRIKE_FRAME_SECONDS = 0.12;
const EXPLOSION_FRAME_SECONDS = 0.06;

/** Seconds between bubble puffs over poisoned enemies. */
const POISON_BUBBLE_INTERVAL = 0.2;

/** Seconds between trail specks behind each projectile. */
const TRAIL_INTERVAL = 0.04;

/**
 * Turns simulation events into visual feedback: particles, GSAP tweens, floating numbers
 * and screen shake. Everything is pooled and capped so heavy waves cannot flood the scene.
 */
export class EffectsRenderer {
  private readonly particles: ParticleSystem;
  private readonly ghosts: Pool<Sprite>;
  private readonly rings: Pool<Sprite>;
  private readonly texts: Pool<BitmapText>;
  private readonly layer: Container;
  private readonly textLayer = new Container({ label: 'floating-text' });
  private readonly cleanups: (() => void)[] = [];
  private readonly shakeState = { strength: 0 };
  private poisonBubbleTimer = 0;
  private trailTimer = 0;

  constructor(
    private readonly world: World,
    private readonly map: MapSystem,
    private readonly scene: SceneManager,
    private readonly textures: TextureManager,
    private readonly animations: AnimationManager,
    private readonly entities: EntityRenderer,
  ) {
    this.layer = scene.layer('effects');
    const particleLayer = new Container({ label: 'particles' });
    this.layer.addChild(particleLayer, this.textLayer);

    this.particles = new ParticleSystem(() => {
      const sprite = new Sprite({ texture: textures.get('spark'), anchor: 0.5, visible: false });
      particleLayer.addChild(sprite);
      return sprite;
    }, 500);
    this.ghosts = new Pool(() => this.addSprite(this.layer), 40);
    this.rings = new Pool(() => this.addSprite(this.layer, textures.get('ring')), 24);
    this.texts = new Pool(() => {
      const text = new BitmapText({ text: '', style: DAMAGE_STYLE, anchor: 0.5, visible: false });
      this.textLayer.addChild(text);
      return text;
    }, 60);

    this.subscribe();
  }

  /** Called when a tower view first appears. */
  playBuild(view: TowerView): void {
    this.animations.killTweensOf(...view.animationTargets);
    view.build();
    this.animations.fromTo(
      view.scale,
      { x: 0.2, y: 0.2 },
      { x: 1, y: 1, duration: 0.45, ease: 'back.out(2.2)' },
    );
    this.animations.fromTo(view, { alpha: 0 }, { alpha: 1, duration: 0.2 });
  }

  /** Advances particles by real elapsed time. */
  update(dt: number): void {
    this.poisonBubbleTimer -= dt;
    if (this.poisonBubbleTimer <= 0) {
      this.poisonBubbleTimer += POISON_BUBBLE_INTERVAL;
      for (const enemy of this.world.enemies) {
        if (enemy.poison.remaining > 0) {
          this.particles.burst(enemy.position.x, enemy.position.y - 14, POISON_BUBBLES);
        }
      }
    }
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer += TRAIL_INTERVAL;
      for (const projectile of this.world.projectiles) {
        const y = projectile.position.y - muzzleLift(projectile, this.world);
        this.particles.burst(projectile.position.x, y, TRAIL[projectile.visual]);
      }
    }
    this.particles.update(dt);
    this.scene.applyShake();
  }

  /** Removes all transient effects, e.g. on a new game. */
  clear(): void {
    this.particles.clear();
  }

  destroy(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups.length = 0;
    this.particles.clear();
  }

  private subscribe(): void {
    const { events } = this.world;
    this.cleanups.push(
      events.on('towerPlaced', ({ tower }) => {
        this.particles.burst(tower.position.x, tower.position.y + 14, BUILD_DUST);
      }),
      events.on('towerUpgraded', ({ tower }) => {
        this.particles.burst(tower.position.x, tower.position.y, UPGRADE_SPARKLE);
        this.ring(tower.position, 20, tower.attack.range, 0xffd76a, 0.6);
        const view = this.entities.towerView(tower.id);
        if (view) {
          view.build();
          this.animations.killTweensOf(view.scale);
          this.animations
            .timeline()
            .to(view.scale, { x: 1.3, y: 1.3, duration: 0.12, ease: 'power2.out' })
            .to(view.scale, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
        }
      }),
      events.on('towerSold', ({ tower, refund }) => {
        this.particles.burst(tower.position.x, tower.position.y, COINS);
        this.floatText(tower.position, `+${refund}`, 0xffd76a, 1.1);
      }),
      events.on('projectileFired', ({ projectile }) => {
        // The shot's recoil frame does the squash; scaling pixel art would smear its grid.
        this.entities.towerView(projectile.sourceTowerId)?.fire();
      }),
      events.on('projectileHit', ({ projectile, enemy, damage }) => {
        this.entities.enemyView(enemy.id)?.flash();
        this.particles.burst(enemy.position.x, enemy.position.y, IMPACT[projectile.visual]);
        if (damage >= 1) {
          const color = projectile.damageType === 'magic' ? 0xb8ccff : 0xffffff;
          this.floatText(enemy.position, String(Math.round(damage)), color, 0.8);
        }
      }),
      events.on('projectileExploded', ({ x, y, radius }) => {
        // The drawn blast spans the splash diameter (explosion art is 16 art pixels wide).
        const scale = Math.max(1, Math.round((radius * 2) / (16 * PIXEL_SCALE)));
        this.playFrames({ x, y }, 'explosion', 1, EXPLOSION_FRAME_SECONDS, { scale });
        this.particles.burst(x, y, EXPLOSION);
        this.particles.burst(x, y, SMOKE);
        this.ring({ x, y }, 8, radius, 0xffb060, 0.35);
        this.shake(3, 0.2);
      }),
      events.on('enemyKilled', ({ enemy }) => {
        this.particles.burst(enemy.position.x, enemy.position.y, deathBurst(enemy.type));
        const art = ENEMY_ART[enemy.type];
        if (art) {
          const facing = this.entities.enemyView(enemy.id)?.facing ?? 1;
          const hover = art.hover ?? 0;
          // A flyer drops to the ground as it dies.
          this.playFrames(enemy.position, art.death, facing, art.deathFrameSeconds, {
            lift: [hover],
            drop: hover,
          });
        } else {
          this.ghost(enemy.position, `enemy:${enemy.type}`, enemy.boss ? 1.2 : 0.45);
        }
        this.floatText(
          { x: enemy.position.x, y: enemy.position.y - 18 },
          `+${enemy.reward}`,
          0xffd76a,
          enemy.boss ? 1.6 : 1,
        );
        if (enemy.boss) this.shake(14, 0.9);
      }),
      events.on('enemyReachedBase', ({ enemy }) => {
        const base = this.map.path.end;
        const art = ENEMY_ART[enemy.type];
        if (art?.strike) {
          const facing = this.entities.enemyView(enemy.id)?.facing ?? 1;
          this.playFrames(enemy.position, art.strike, facing, STRIKE_FRAME_SECONDS, {
            lift: art.strikeLift,
          });
        }
        this.particles.burst(base.x, base.y, BASE_HIT);
        this.ring(base, 10, this.map.cellSize, 0xff5b5b, 0.4);
        this.shake(enemy.boss ? 18 : 6, enemy.boss ? 0.8 : 0.3);
      }),
      events.on('bossSpawned', () => {
        const spawn = this.map.path.start;
        this.ring(spawn, 10, this.map.cellSize * 3, 0xff3b3b, 1.2);
        this.ring(spawn, 10, this.map.cellSize * 2, 0xffd76a, 0.9);
        this.shake(10, 1.2);
      }),
      events.on('reset', () => this.clear()),
    );
  }

  private addSprite(layer: Container, texture = this.textures.get('pixel')): Sprite {
    const sprite = new Sprite({ texture, anchor: 0.5, visible: false });
    layer.addChild(sprite);
    return sprite;
  }

  /** Expanding, fading circle, e.g. explosion shockwave or upgraded range. */
  private ring(at: Position, from: number, to: number, tint: number, duration: number): void {
    const ring = this.rings.acquire();
    if (!ring) return;
    ring.position.set(at.x, at.y);
    ring.tint = tint;
    ring.visible = true;
    this.animations.fromTo(
      ring.scale,
      { x: from / RING_RADIUS, y: from / RING_RADIUS },
      { x: to / RING_RADIUS, y: to / RING_RADIUS, duration, ease: 'power2.out' },
    );
    this.animations.fromTo(
      ring,
      { alpha: 0.9 },
      {
        alpha: 0,
        duration,
        ease: 'power1.in',
        onComplete: () => {
          ring.visible = false;
          this.rings.release(ring);
        },
      },
    );
  }

  /**
   * Plays a pixel-art animation once at `at`, mirrored when `facing` is -1.
   * `lift` raises the sprite per frame (the last value holds); `drop` lowers it smoothly
   * over the whole animation, e.g. a flyer falling to the ground.
   */
  private playFrames(
    at: Position,
    key: AnimationKey,
    facing: number,
    frameSeconds: number,
    {
      lift = [],
      drop = 0,
      scale = 1,
    }: { lift?: readonly number[] | undefined; drop?: number; scale?: number } = {},
  ): void {
    const sprite = this.ghosts.acquire();
    if (!sprite) return;
    const frames = this.textures.getFrames(key);
    showGhost(sprite, frames[0]!, at);
    // Whole-number scales keep every art pixel the same size.
    sprite.scale.set(facing * scale, scale);
    const playhead = { frame: 0 };
    const place = (frame: number): void => {
      const raise = lift[Math.min(frame, lift.length - 1)] ?? 0;
      const fall = drop * Math.min(playhead.frame / frames.length, 1);
      sprite.texture = frames[frame]!;
      // Whole pixels keep the art crisp while it moves.
      sprite.y = Math.round(at.y - raise + fall);
    };
    place(0);
    this.animations.to(playhead, {
      frame: frames.length,
      duration: frames.length * frameSeconds,
      ease: 'none',
      onUpdate: () => place(Math.min(Math.floor(playhead.frame), frames.length - 1)),
      onComplete: () => {
        sprite.visible = false;
        this.ghosts.release(sprite);
      },
    });
  }

  /** A copy of a dead enemy that spins, shrinks and fades. */
  private ghost(at: Position, texture: Parameters<TextureManager['get']>[0], duration: number) {
    const ghost = this.ghosts.acquire();
    if (!ghost) return;
    showGhost(ghost, this.textures.get(texture), at);
    this.animations.to(ghost.scale, { x: 0.2, y: 0.2, duration, ease: 'back.in(2)' });
    this.animations.to(ghost, {
      rotation: Math.PI * 0.75,
      alpha: 0,
      duration,
      ease: 'power2.in',
      onComplete: () => {
        ghost.visible = false;
        this.ghosts.release(ghost);
      },
    });
  }

  /** Floating number that pops up and fades, for damage and gold. */
  private floatText(at: Position, value: string, tint: number, scale: number): void {
    const text = this.texts.acquire();
    if (!text) return;
    text.text = value;
    text.tint = tint;
    text.position.set(at.x + (Math.random() - 0.5) * 16, at.y - 10);
    text.alpha = 1;
    text.visible = true;
    this.animations.fromTo(
      text.scale,
      { x: scale * 0.4, y: scale * 0.4 },
      { x: scale, y: scale, duration: 0.18, ease: 'back.out(3)' },
    );
    this.animations.to(text, {
      y: text.y - 28,
      alpha: 0,
      duration: 0.8,
      ease: 'power1.in',
      onComplete: () => {
        text.visible = false;
        this.texts.release(text);
      },
    });
  }

  private shake(strength: number, duration: number): void {
    const state = this.shakeState;
    if (strength < state.strength) return;
    this.animations.killTweensOf(state);
    state.strength = strength;
    const offset = this.scene.shake;
    this.animations.to(state, {
      strength: 0,
      duration,
      ease: 'power2.out',
      onUpdate: () => {
        offset.x = (Math.random() - 0.5) * 2 * state.strength;
        offset.y = (Math.random() - 0.5) * 2 * state.strength;
      },
      onComplete: () => {
        offset.x = 0;
        offset.y = 0;
      },
    });
  }
}

/** Resets a pooled ghost sprite, whichever effect used it last. */
function showGhost(sprite: Sprite, texture: Texture, at: Position): void {
  sprite.texture = texture;
  sprite.position.set(at.x, at.y);
  sprite.rotation = 0;
  sprite.alpha = 1;
  sprite.scale.set(1);
  sprite.tint = 0xffffff;
  sprite.visible = true;
}
