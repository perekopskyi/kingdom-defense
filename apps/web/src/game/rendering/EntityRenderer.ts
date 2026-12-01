import { Container, Sprite, type Texture } from 'pixi.js';
import { ANIMATIONS, ENEMY_ART, PROJECTILE_ART, towerAnimation } from '../art/animations';
import { PIXEL_SCALE } from '../art/palette';
import type { World } from '../core/World';
import type { EnemyEntity, TowerEntity } from '../entities/Entity';
import type { TextureManager } from './TextureManager';
import type { SceneManager } from './SceneManager';
import { ViewPool } from './ViewPool';
import { muzzleLift } from './muzzle';

const HEALTH_BAR = {
  /** Cells across a normal enemy's bar; the boss gets twice as many. */
  cells: 9,
  /** World pixels per cell: one art pixel. */
  cell: PIXEL_SCALE,
  height: 6,
  border: 2,
  frame: 0x1e140c,
  empty: 0x3a3138,
} as const;
/** How long a hit turns an enemy white. */
const HIT_FLASH_SECONDS = 0.07;
const POISON_TINT = 0xa8ff8a;
const SHADOW_ALPHA = 0.28;
/** World pixels from a tower's cell centre down to its feet: the cell's bottom edge. */
const TOWER_FEET = 32;
const BUILD_FRAME_SECONDS = 0.08;
const IDLE_FPS = 2;
const SHOT_FRAME_SECONDS = 0.07;
const PROJECTILE_FPS = 10;
/** Draw order offset that keeps flyers above every walker. */
const FLYER_LAYER = 100_000;

export class EnemyView extends Container {
  readonly body: Sprite;
  /** Lives in the shadows layer, below every body. */
  private readonly shadow: Sprite;
  /** Lives in the health-bar layer, above every body. */
  private readonly bar = new Container({ label: 'health-bar' });
  private readonly barFrame: Sprite;
  private readonly barBack: Sprite;
  private readonly barFill: Sprite;
  /** 1 faces right, -1 faces left (mirrored). */
  private facingX = 1;
  private lastX: number | null = null;
  /** Set by `flash()`; the flash starts on the next update so it uses render time. */
  private pendingFlash = false;
  private flashUntil = -1;

  constructor(
    private readonly textures: TextureManager,
    shadowLayer: Container,
    barLayer: Container,
  ) {
    super({ label: 'enemy' });
    this.body = new Sprite({ texture: textures.get('enemy:basic'), anchor: 0.5 });
    this.addChild(this.body);
    this.shadow = new Sprite({
      texture: textures.getFrames('shadow')[0]!,
      anchor: 0.5,
      alpha: SHADOW_ALPHA,
      visible: false,
    });
    shadowLayer.addChild(this.shadow);
    const pixel = textures.get('pixel');
    this.barFrame = new Sprite({ texture: pixel, tint: HEALTH_BAR.frame });
    this.barBack = new Sprite({ texture: pixel, tint: HEALTH_BAR.empty });
    this.barFill = new Sprite({ texture: pixel });
    this.bar.addChild(this.barFrame, this.barBack, this.barFill);
    this.bar.visible = false;
    barLayer.addChild(this.bar);
  }

  /** Direction the sprite faces: 1 right, -1 left. */
  get facing(): number {
    return this.facingX;
  }

  /** Turns the body white for a moment, e.g. when a projectile hits. */
  flash(): void {
    this.pendingFlash = true;
  }

  /** Forgets the previous entity when the pool hands this view to a new one. */
  reset(): void {
    this.facingX = 1;
    this.lastX = null;
    this.pendingFlash = false;
    this.flashUntil = -1;
  }

  /** Hides the parts that live in other layers; the pool hides the view itself. */
  hide(): void {
    this.shadow.visible = false;
    this.bar.visible = false;
  }

  /** `time` drives procedural sprite animation (walk bob, wing flap). */
  update(enemy: EnemyEntity, time: number): void {
    this.position.set(enemy.position.x, enemy.position.y);
    // Sorted by where it touches the ground (towers too): nearer the viewer draws on top.
    this.zIndex =
      enemy.position.y + this.body.texture.height / 2 + (enemy.flying ? FLYER_LAYER : 0);
    this.body.tint = enemy.poison.remaining > 0 ? POISON_TINT : 0xffffff;
    if (this.lastX !== null) {
      const dx = enemy.position.x - this.lastX;
      // Vertical path segments keep the last horizontal direction.
      if (Math.abs(dx) > 0.01) this.facingX = Math.sign(dx);
    }
    this.lastX = enemy.position.x;
    if (this.pendingFlash) {
      this.pendingFlash = false;
      this.flashUntil = time + HIT_FLASH_SECONDS;
    }

    const art = ENEMY_ART[enemy.type];
    if (art) {
      const flashing = time < this.flashUntil;
      // Frames advance with distance walked, so feet never slide and slowed enemies step slower.
      const frames = this.textures.getFrames(flashing ? art.flash : art.walk);
      this.body.texture = frames[Math.floor(enemy.movement.distance / art.stride) % frames.length]!;
      if (flashing) this.body.tint = 0xffffff;
      // Whole pixels only: a fractional bob makes nearest-sampled art shimmer.
      const bob = art.hover ? Math.round(Math.sin((time + enemy.id * 0.37) * 4) * 2) : 0;
      this.body.position.set(0, -(art.hover ?? 0) + bob);
      this.body.rotation = 0;
      this.body.scale.set(this.facingX, 1);
      // On the ground under the feet, whatever the body is doing.
      this.shadow.visible = true;
      this.shadow.scale.set(art.shadowScale ?? 1, 1);
      this.shadow.position.set(
        enemy.position.x,
        enemy.position.y + this.body.texture.height / 2 - 6,
      );
    } else {
      this.shadow.visible = false;
      this.body.texture = this.textures.get(`enemy:${enemy.type}`);
      this.animatePlaceholder(enemy, time);
    }
    this.updateHealthBar(enemy);
  }

  private animatePlaceholder(enemy: EnemyEntity, time: number): void {
    this.body.position.set(0, 0);
    this.body.rotation = 0;
    this.body.scale.set(1);
    const phase = time + enemy.id * 0.37;
    switch (enemy.type) {
      case 'flying':
        this.body.y = -6 + Math.sin(phase * 4) * 3;
        this.body.scale.set(1 + Math.sin(phase * 14) * 0.08, 1);
        break;
      case 'boss':
        this.body.y = Math.abs(Math.sin(phase * 3)) * -3;
        this.body.rotation = Math.sin(phase * 1.5) * 0.06;
        break;
      case 'fast':
        this.body.y = Math.abs(Math.sin(phase * 14)) * -3;
        break;
      case 'tank':
        this.body.y = Math.abs(Math.sin(phase * 5)) * -1.5;
        break;
      default:
        this.body.y = Math.abs(Math.sin(phase * 9)) * -2.5;
    }
  }

  /** A framed bar of whole cells, so it reads as pixel art too. */
  private updateHealthBar(enemy: EnemyEntity): void {
    const ratio = Math.max(0, Math.min(1, enemy.health.current / enemy.health.max));
    const show = ratio < 1 || enemy.boss;
    this.bar.visible = show;
    if (!show) return;

    const cells = enemy.boss ? HEALTH_BAR.cells * 2 : HEALTH_BAR.cells;
    const width = cells * HEALTH_BAR.cell;
    const art = ENEMY_ART[enemy.type];
    // Pixel art often has empty rows above the head; sit the bar on the drawn top instead.
    const drawnTop = art ? ANIMATIONS[art.walk].opaqueTop * PIXEL_SCALE - (art.hover ?? 0) : 0;
    const top = -this.body.texture.height / 2 + drawnTop - 10;
    const border = HEALTH_BAR.border;
    this.bar.position.set(
      Math.round(enemy.position.x - width / 2),
      Math.round(enemy.position.y + top),
    );
    this.barFrame.position.set(-border, -border);
    this.barFrame.width = width + 2 * border;
    this.barFrame.height = HEALTH_BAR.height + 2 * border;
    this.barBack.width = width;
    this.barBack.height = HEALTH_BAR.height;
    // Round up, so a nearly dead enemy still shows one cell.
    this.barFill.width = Math.ceil(ratio * cells) * HEALTH_BAR.cell;
    this.barFill.height = HEALTH_BAR.height;
    this.barFill.tint = ratio > 0.5 ? 0x5ad35a : ratio > 0.25 ? 0xe0b44c : 0xd34a4a;
  }
}

export class TowerView extends Container {
  readonly body: Sprite;
  /** Set by `fire()`/`build()`; they start on the next update so they use render time. */
  private pendingShot = false;
  private pendingBuild = false;
  private shotStartedAt: number | null = null;
  private buildStartedAt: number | null = null;

  constructor(private readonly textures: TextureManager) {
    super({ label: 'tower' });
    // The view's origin is the tower's feet, so build and upgrade tweens grow it from the
    // ground; the top rises into the cell above.
    this.body = new Sprite({
      texture: textures.getFrames(towerAnimation('archer', 1, 'idle'))[0]!,
      anchor: { x: 0.5, y: 1 },
    });
    this.addChild(this.body);
  }

  /** Plays the shot animation, unless one has only just started. */
  fire(): void {
    this.pendingShot = true;
  }

  /** Plays the tower rising out of the ground, e.g. when built or upgraded. */
  build(): void {
    this.pendingBuild = true;
  }

  /** Forgets the previous tower when the pool hands this view to a new one. */
  reset(): void {
    this.pendingShot = false;
    this.pendingBuild = false;
    this.shotStartedAt = null;
    this.buildStartedAt = null;
  }

  update(tower: TowerEntity, time: number): void {
    const feet = tower.position.y + TOWER_FEET;
    this.position.set(tower.position.x, feet);
    this.zIndex = feet;
    this.startPending(time);
    this.body.texture =
      this.playing(tower, 'build', this.buildStartedAt, BUILD_FRAME_SECONDS, time) ??
      this.playing(tower, 'shot', this.shotStartedAt, SHOT_FRAME_SECONDS, time) ??
      this.idleFrame(tower, time);
  }

  /** Every object GSAP may animate on this view. */
  get animationTargets(): object[] {
    return [this, this.scale, this.body, this.body.scale];
  }

  private startPending(time: number): void {
    if (this.pendingBuild) {
      this.pendingBuild = false;
      this.buildStartedAt = time;
    }
    if (this.pendingShot) {
      this.pendingShot = false;
      // Fast towers fire again before a shot ends; restarting every time would flicker
      // between the first two frames, so a shot keeps going until it has flashed.
      const elapsed = this.shotStartedAt === null ? Infinity : time - this.shotStartedAt;
      if (elapsed >= 2 * SHOT_FRAME_SECONDS) this.shotStartedAt = time;
    }
  }

  /** The current frame of a one-shot animation, or null once it has finished. */
  private playing(
    tower: TowerEntity,
    kind: 'build' | 'shot',
    startedAt: number | null,
    frameSeconds: number,
    time: number,
  ): Texture | null {
    if (startedAt === null) return null;
    const frames = this.textures.getFrames(towerAnimation(tower.type, tower.level, kind));
    const frame = frames[Math.floor((time - startedAt) / frameSeconds)];
    if (frame) return frame;
    if (kind === 'build') this.buildStartedAt = null;
    else this.shotStartedAt = null;
    return null;
  }

  private idleFrame(tower: TowerEntity, time: number): Texture {
    const idle = this.textures.getFrames(towerAnimation(tower.type, tower.level, 'idle'));
    return idle[Math.floor((time + tower.id * 0.7) * IDLE_FPS) % idle.length]!;
  }
}

export interface EntityRendererHooks {
  /** A tower view appeared, i.e. a tower was just built. */
  towerShown?: (view: TowerView) => void;
  /** A view returns to the pool; kill its animations. */
  released?: (targets: object[]) => void;
}

/** Mirrors simulation entities into pooled sprites. Reads the world; never writes to it. */
export class EntityRenderer {
  private readonly enemies: ViewPool<EnemyView>;
  private readonly towers: ViewPool<TowerView>;
  private readonly projectiles: ViewPool<Sprite>;

  constructor(
    private readonly world: World,
    scene: SceneManager,
    private readonly textures: TextureManager,
    hooks: EntityRendererHooks = {},
  ) {
    const units = scene.layer('units');
    units.sortableChildren = true;
    const shadows = scene.layer('shadows');
    const bars = scene.layer('healthBars');
    this.enemies = new ViewPool(units, () => new EnemyView(textures, shadows, bars), {
      onShow: (_id, view) => view.reset(),
      onRelease: (view) => {
        view.hide();
        hooks.released?.([view, view.body, view.body.scale]);
      },
    });
    this.towers = new ViewPool(units, () => new TowerView(textures), {
      onShow: (_id, view) => {
        view.reset();
        hooks.towerShown?.(view);
      },
      onRelease: (view) => {
        hooks.released?.(view.animationTargets);
        view.scale.set(1);
        view.body.scale.set(1);
        view.alpha = 1;
      },
    });
    this.projectiles = new ViewPool(
      scene.layer('projectiles'),
      () =>
        new Sprite({ texture: textures.getFrames(PROJECTILE_ART.arrow.frames)[0]!, anchor: 0.5 }),
    );
  }

  enemyView(id: number): EnemyView | undefined {
    return this.enemies.get(id);
  }

  towerView(id: number): TowerView | undefined {
    return this.towers.get(id);
  }

  sync(time: number): void {
    const { world } = this;

    this.towers.beginFrame();
    for (const tower of world.towers) this.towers.acquire(tower.id).update(tower, time);
    this.towers.endFrame();

    this.enemies.beginFrame();
    for (const enemy of world.enemies) this.enemies.acquire(enemy.id).update(enemy, time);
    this.enemies.endFrame();

    this.projectiles.beginFrame();
    for (const projectile of world.projectiles) {
      const view = this.projectiles.acquire(projectile.id);
      const art = PROJECTILE_ART[projectile.visual];
      const frames = this.textures.getFrames(art.frames);
      view.texture = frames[Math.floor(time * PROJECTILE_FPS) % frames.length]!;
      view.position.set(
        projectile.position.x,
        projectile.position.y - muzzleLift(projectile, world),
      );
      view.rotation = art.rotates
        ? Math.atan2(
            projectile.destination.y - projectile.position.y,
            projectile.destination.x - projectile.position.x,
          )
        : 0;
    }
    this.projectiles.endFrame();
  }
}
