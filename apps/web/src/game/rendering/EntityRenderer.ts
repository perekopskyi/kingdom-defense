import { Container, Sprite } from 'pixi.js';
import type { World } from '../core/World';
import type { TextureManager } from './TextureManager';
import type { SceneManager } from './SceneManager';
import { ViewPool } from './ViewPool';

const HEALTH_BAR = { width: 36, height: 5, offsetY: -28 } as const;

class EnemyView extends Container {
  readonly body: Sprite;
  readonly barBack: Sprite;
  readonly barFill: Sprite;

  constructor(textures: TextureManager) {
    super({ label: 'enemy' });
    this.body = new Sprite({ texture: textures.get('enemy:basic'), anchor: 0.5 });
    const pixel = textures.get('pixel');
    this.barBack = new Sprite({ texture: pixel, tint: 0x1a1a1a });
    this.barFill = new Sprite({ texture: pixel, tint: 0x5ad35a });
    for (const bar of [this.barBack, this.barFill]) {
      bar.position.set(-HEALTH_BAR.width / 2, HEALTH_BAR.offsetY);
      bar.height = HEALTH_BAR.height;
    }
    this.barBack.width = HEALTH_BAR.width;
    this.addChild(this.body, this.barBack, this.barFill);
  }

  setHealth(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    this.barFill.width = HEALTH_BAR.width * clamped;
    this.barFill.tint = clamped > 0.5 ? 0x5ad35a : clamped > 0.25 ? 0xe0b44c : 0xd34a4a;
    const showBar = clamped < 1;
    this.barBack.visible = showBar;
    this.barFill.visible = showBar;
  }
}

/** Mirrors simulation entities into pooled sprites. Reads the world; never writes to it. */
export class EntityRenderer {
  private readonly enemies: ViewPool<EnemyView>;
  private readonly towers: ViewPool<Sprite>;
  private readonly projectiles: ViewPool<Sprite>;

  constructor(
    private readonly world: World,
    scene: SceneManager,
    textures: TextureManager,
  ) {
    this.enemies = new ViewPool(scene.layer('enemies'), () => new EnemyView(textures));
    this.towers = new ViewPool(
      scene.layer('towers'),
      () => new Sprite({ texture: textures.get('tower:archer'), anchor: 0.5 }),
    );
    this.projectiles = new ViewPool(
      scene.layer('projectiles'),
      () => new Sprite({ texture: textures.get('projectile:arrow'), anchor: 0.5 }),
    );
  }

  sync(): void {
    const { world } = this;

    this.towers.beginFrame();
    for (const tower of world.towers) {
      this.towers.acquire(tower.id).position.set(tower.position.x, tower.position.y);
    }
    this.towers.endFrame();

    this.enemies.beginFrame();
    for (const enemy of world.enemies) {
      const view = this.enemies.acquire(enemy.id);
      view.position.set(enemy.position.x, enemy.position.y);
      view.setHealth(enemy.health.current / enemy.health.max);
    }
    this.enemies.endFrame();

    this.projectiles.beginFrame();
    for (const projectile of world.projectiles) {
      const view = this.projectiles.acquire(projectile.id);
      view.position.set(projectile.position.x, projectile.position.y);
      view.rotation = Math.atan2(
        projectile.destination.y - projectile.position.y,
        projectile.destination.x - projectile.position.x,
      );
    }
    this.projectiles.endFrame();
  }
}
