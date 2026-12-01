import { Application, Graphics } from 'pixi.js';
import type { GridPoint } from '@kd/shared';
import type { Renderer } from '../core/GameEngine';
import type { Gameplay } from '../core/createGameplay';
import { TOWERS, type TowerType } from '../config/towers';
import type { EntityId } from '../entities/Entity';
import { SceneManager } from './SceneManager';
import { drawMap } from './MapRenderer';
import { TextureManager } from './TextureManager';
import { EntityRenderer } from './EntityRenderer';
import { CellHighlight, type CellClickHandler } from './CellHighlight';

/**
 * PixiJS implementation of the engine's Renderer port.
 * The Pixi ticker is disabled: the engine's GameLoop decides when a frame is drawn.
 */
export class PixiRenderer implements Renderer {
  private readonly resizeObserver: ResizeObserver;
  private readonly entities: EntityRenderer;
  private readonly highlight: CellHighlight;
  private readonly selectionRing = new Graphics({ label: 'selection' });
  private selectedTowerId: EntityId | null = null;
  private drawnSelection = '';
  private destroyed = false;

  private constructor(
    private readonly app: Application,
    private readonly scene: SceneManager,
    private readonly textures: TextureManager,
    private readonly host: HTMLElement,
    private readonly gameplay: Gameplay,
  ) {
    this.entities = new EntityRenderer(gameplay.world, scene, textures);
    this.highlight = new CellHighlight(
      gameplay.map,
      scene.world,
      scene.layer('map'),
      scene.layer('overlay'),
    );
    scene.layer('overlay').addChild(this.selectionRing);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
  }

  static async create(host: HTMLElement, gameplay: Gameplay): Promise<PixiRenderer> {
    const app = new Application();
    await app.init({
      autoStart: false,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
      background: 0x1d2b1a,
      width: host.clientWidth || 1,
      height: host.clientHeight || 1,
    });
    app.ticker.stop();
    host.appendChild(app.canvas);

    const scene = new SceneManager(app.stage);
    drawMap(scene.layer('map'), gameplay.map.config);
    const textures = new TextureManager(app.renderer);
    return new PixiRenderer(app, scene, textures, host, gameplay);
  }

  set onCellClick(handler: CellClickHandler | null) {
    this.highlight.onCellClick = handler;
  }

  /** Shows placement validity and range for `type` under the cursor; null leaves build mode. */
  setBuildPreview(type: TowerType | null): void {
    if (!type) {
      this.highlight.setPreview(null);
      return;
    }
    const { towers, map } = this.gameplay;
    this.highlight.setPreview({
      range: TOWERS[type].levels[0].range * map.cellSize,
      canPlace: (cell: GridPoint) => towers.canPlace(type, cell).ok,
    });
  }

  /** Re-checks the hover highlight, e.g. after gold changed. */
  refreshHighlight(): void {
    this.highlight.refresh();
  }

  setSelectedTower(id: EntityId | null): void {
    this.selectedTowerId = id;
  }

  render(_alpha: number): void {
    if (this.destroyed) return;
    this.entities.sync();
    this.drawSelection();
    this.app.render();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.app.destroy({ removeView: true }, { children: true });
    this.textures.destroy();
  }

  /** Redraws the range ring only when the selection or its range changes. */
  private drawSelection(): void {
    const tower =
      this.selectedTowerId === null
        ? undefined
        : this.gameplay.world.getTower(this.selectedTowerId);
    const key = tower ? `${tower.id}:${tower.attack.range}` : '';
    if (key === this.drawnSelection) return;
    this.drawnSelection = key;
    const g = this.selectionRing.clear();
    if (!tower) return;
    g.circle(tower.position.x, tower.position.y, tower.attack.range)
      .fill({ color: 0xffd76a, alpha: 0.08 })
      .stroke({ width: 2, color: 0xffd76a, alpha: 0.7 });
  }

  private resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.app.renderer.resize(width, height);
    const { map } = this.gameplay;
    this.scene.fit(width, height, map.width, map.height);
  }
}
