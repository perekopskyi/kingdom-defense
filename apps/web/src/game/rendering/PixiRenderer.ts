import { Application } from 'pixi.js';
import type { Renderer } from '../core/GameEngine';
import type { MapConfig } from '../config/map';
import { SceneManager } from './SceneManager';
import { drawMap } from './MapRenderer';

/**
 * PixiJS implementation of the engine's Renderer port.
 * The Pixi ticker is disabled: the engine's GameLoop decides when a frame is drawn.
 */
export class PixiRenderer implements Renderer {
  private readonly resizeObserver: ResizeObserver;
  private destroyed = false;

  private constructor(
    private readonly app: Application,
    private readonly scene: SceneManager,
    private readonly host: HTMLElement,
    private readonly map: MapConfig,
  ) {
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
  }

  static async create(host: HTMLElement, map: MapConfig): Promise<PixiRenderer> {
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
    drawMap(scene.layer('map'), map);
    return new PixiRenderer(app, scene, host, map);
  }

  render(_alpha: number): void {
    if (!this.destroyed) this.app.render();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.app.destroy({ removeView: true }, { children: true, texture: true });
  }

  private resize(): void {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.app.renderer.resize(width, height);
    this.scene.fit(
      width,
      height,
      this.map.cols * this.map.cellSize,
      this.map.rows * this.map.cellSize,
    );
  }
}
