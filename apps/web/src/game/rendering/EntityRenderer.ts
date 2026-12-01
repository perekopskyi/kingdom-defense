import { Container, Sprite } from 'pixi.js';
import { ANIMATIONS, ENEMY_ART } from '../art/animations';
import { PIXEL_SCALE } from '../art/palette';
import type { World } from '../core/World';
import type { EnemyEntity, TowerEntity } from '../entities/Entity';
import type { TextureManager } from './TextureManager';
import type { SceneManager } from './SceneManager';
import { ViewPool } from './ViewPool';

const HEALTH_BAR = { width: 36, height: 5 } as const;
const MAX_PIPS = 3;
const POISON_TINT = 0xa8ff8a;
const SHADOW_ALPHA = 0.28;
/** Draw order offset that keeps flyers above every walker. */
const FLYER_LAYER = 100_000;

export class EnemyView extends Container {
  readonly body: Sprite;
  private readonly shadow: Sprite;
  private readonly barBack: Sprite;
  private readonly barFill: Sprite;
  /** 1 faces right, -1 faces left (mirrored). */
  private facingX = 1;
  private lastX: number | null = null;

  constructor(private readonly textures: TextureManager) {
    super({ label: 'enemy' });
    this.body = new Sprite({ texture: textures.get('enemy:basic'), anchor: 0.5 });
    this.shadow = new Sprite({
      texture: textures.getFrames('shadow')[0]!,
      anchor: 0.5,
      alpha: SHADOW_ALPHA,
      visible: false,
    });
    const pixel = textures.get('pixel');
    this.barBack = new Sprite({ texture: pixel, tint: 0x1a1a1a });
    this.barFill = new Sprite({ texture: pixel, tint: 0x5ad35a });
    this.addChild(this.shadow, this.body, this.barBack, this.barFill);
  }

  /** Direction the sprite faces: 1 right, -1 left. */
  get facing(): number {
    return this.facingX;
  }

  /** Forgets the previous entity when the pool hands this view to a new one. */
  reset(): void {
    this.facingX = 1;
    this.lastX = null;
  }

  /** `time` drives procedural sprite animation (walk bob, wing flap). */
  update(enemy: EnemyEntity, time: number): void {
    this.position.set(enemy.position.x, enemy.position.y);
    // Lower on screen means nearer the viewer, so it draws on top.
    this.zIndex = enemy.position.y + (enemy.flying ? FLYER_LAYER : 0);
    this.body.tint = enemy.poison.remaining > 0 ? POISON_TINT : 0xffffff;
    if (this.lastX !== null) {
      const dx = enemy.position.x - this.lastX;
      // Vertical path segments keep the last horizontal direction.
      if (Math.abs(dx) > 0.01) this.facingX = Math.sign(dx);
    }
    this.lastX = enemy.position.x;

    const art = ENEMY_ART[enemy.type];
    if (art) {
      // Frames advance with distance walked, so feet never slide and slowed enemies step slower.
      const frames = this.textures.getFrames(art.walk);
      this.body.texture = frames[Math.floor(enemy.movement.distance / art.stride) % frames.length]!;
      const bob = art.hover ? Math.sin((time + enemy.id * 0.37) * 4) * 2 : 0;
      this.body.position.set(0, -(art.hover ?? 0) + bob);
      this.body.rotation = 0;
      this.body.scale.set(this.facingX, 1);
      this.shadow.visible = true;
      this.shadow.scale.set(art.shadowScale ?? 1, 1);
      // On the ground under the feet, whatever the body is doing.
      this.shadow.y = this.body.texture.height / 2 - 6;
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

  private updateHealthBar(enemy: EnemyEntity): void {
    const ratio = Math.max(0, Math.min(1, enemy.health.current / enemy.health.max));
    const width = enemy.boss ? HEALTH_BAR.width * 2 : HEALTH_BAR.width;
    const art = ENEMY_ART[enemy.type];
    // Pixel art often has empty rows above the head; sit the bar on the drawn top instead.
    const drawnTop = art ? ANIMATIONS[art.walk].opaqueTop * PIXEL_SCALE - (art.hover ?? 0) : 0;
    const top = -this.body.texture.height / 2 + drawnTop - 10;
    this.barBack.position.set(-width / 2, top);
    this.barBack.width = width;
    this.barBack.height = HEALTH_BAR.height;
    this.barFill.position.set(-width / 2, top);
    this.barFill.width = width * ratio;
    this.barFill.height = HEALTH_BAR.height;
    this.barFill.tint = ratio > 0.5 ? 0x5ad35a : ratio > 0.25 ? 0xe0b44c : 0xd34a4a;
    const showBar = ratio < 1 || enemy.boss;
    this.barBack.visible = showBar;
    this.barFill.visible = showBar;
  }
}

export class TowerView extends Container {
  readonly body: Sprite;
  private readonly pips: Sprite[] = [];

  constructor(private readonly textures: TextureManager) {
    super({ label: 'tower' });
    this.body = new Sprite({ texture: textures.get('tower:archer'), anchor: 0.5 });
    this.addChild(this.body);
    for (let i = 0; i < MAX_PIPS; i++) {
      const pip = new Sprite({ texture: textures.get('pip'), anchor: 0.5 });
      pip.position.set((i - (MAX_PIPS - 1) / 2) * 9, 20);
      this.pips.push(pip);
      this.addChild(pip);
    }
  }

  update(tower: TowerEntity): void {
    this.position.set(tower.position.x, tower.position.y);
    this.body.texture = this.textures.get(`tower:${tower.type}`);
    for (const [i, pip] of this.pips.entries()) pip.visible = i < tower.level;
  }

  /** Every object GSAP may animate on this view. */
  get animationTargets(): object[] {
    return [this, this.scale, this.body, this.body.scale];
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
    scene.layer('enemies').sortableChildren = true;
    this.enemies = new ViewPool(scene.layer('enemies'), () => new EnemyView(textures), {
      onShow: (_id, view) => view.reset(),
      onRelease: (view) => hooks.released?.([view, view.body, view.body.scale]),
    });
    this.towers = new ViewPool(scene.layer('towers'), () => new TowerView(textures), {
      onShow: (_id, view) => hooks.towerShown?.(view),
      onRelease: (view) => {
        hooks.released?.(view.animationTargets);
        view.scale.set(1);
        view.body.scale.set(1);
        view.alpha = 1;
      },
    });
    this.projectiles = new ViewPool(
      scene.layer('projectiles'),
      () => new Sprite({ texture: textures.get('projectile:arrow'), anchor: 0.5 }),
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
    for (const tower of world.towers) this.towers.acquire(tower.id).update(tower);
    this.towers.endFrame();

    this.enemies.beginFrame();
    for (const enemy of world.enemies) this.enemies.acquire(enemy.id).update(enemy, time);
    this.enemies.endFrame();

    this.projectiles.beginFrame();
    for (const projectile of world.projectiles) {
      const view = this.projectiles.acquire(projectile.id);
      view.texture = this.textures.get(`projectile:${projectile.visual}`);
      view.position.set(projectile.position.x, projectile.position.y);
      view.rotation = Math.atan2(
        projectile.destination.y - projectile.position.y,
        projectile.destination.x - projectile.position.x,
      );
    }
    this.projectiles.endFrame();
  }
}
