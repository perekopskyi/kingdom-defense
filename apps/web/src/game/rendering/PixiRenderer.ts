import { Application } from 'pixi.js';
import type { Renderer } from '../core/GameEngine';
import type { Gameplay } from '../core/createGameplay';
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

  render(_alpha: number): void {
    if (this.destroyed) return;
    this.entities.sync();
    this.app.render();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.app.destroy({ removeView: true }, { children: true });
    this.textures.destroy();
  }

  private resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.app.renderer.resize(width, height);
    const { map } = this.gameplay;
    this.scene.fit(width, height, map.width, map.height);
  }
}
