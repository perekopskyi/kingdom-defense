import { Container, Sprite } from 'pixi.js';
import type { World } from '../core/World';
import type { EnemyEntity, TowerEntity } from '../entities/Entity';
import type { TextureManager } from './TextureManager';
import type { SceneManager } from './SceneManager';
import { ViewPool } from './ViewPool';

const HEALTH_BAR = { width: 36, height: 5 } as const;
const MAX_PIPS = 3;
const POISON_TINT = 0xa8ff8a;

class EnemyView extends Container {
  readonly body: Sprite;
  private readonly barBack: Sprite;
  private readonly barFill: Sprite;

  constructor(private readonly textures: TextureManager) {
    super({ label: 'enemy' });
    this.body = new Sprite({ texture: textures.get('enemy:basic'), anchor: 0.5 });
    const pixel = textures.get('pixel');
    this.barBack = new Sprite({ texture: pixel, tint: 0x1a1a1a });
    this.barFill = new Sprite({ texture: pixel, tint: 0x5ad35a });
    this.addChild(this.body, this.barBack, this.barFill);
  }

  update(enemy: EnemyEntity): void {
    this.position.set(enemy.position.x, enemy.position.y);
    this.body.texture = this.textures.get(`enemy:${enemy.type}`);
    this.body.tint = enemy.poison.remaining > 0 ? POISON_TINT : 0xffffff;

    const ratio = Math.max(0, Math.min(1, enemy.health.current / enemy.health.max));
    const width = enemy.boss ? HEALTH_BAR.width * 2 : HEALTH_BAR.width;
    const top = -this.body.height / 2 - 8;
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

class TowerView extends Container {
  private readonly body: Sprite;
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
  ) {
    this.enemies = new ViewPool(scene.layer('enemies'), () => new EnemyView(textures));
    this.towers = new ViewPool(scene.layer('towers'), () => new TowerView(textures));
    this.projectiles = new ViewPool(
      scene.layer('projectiles'),
      () => new Sprite({ texture: textures.get('projectile:arrow'), anchor: 0.5 }),
    );
  }

  sync(): void {
    const { world } = this;

    this.towers.beginFrame();
    for (const tower of world.towers) this.towers.acquire(tower.id).update(tower);
    this.towers.endFrame();

    this.enemies.beginFrame();
    for (const enemy of world.enemies) this.enemies.acquire(enemy.id).update(enemy);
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
