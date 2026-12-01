import { Container } from 'pixi.js';
import { pixelPerfectScale } from './pixelScale';

/** Layer order from the specification, bottom to top. */
export const LAYERS = [
  'background',
  'map',
  // Enemy shadows lie on the ground under every tower and enemy, flyers' included.
  'shadows',
  // Towers and enemies share one layer sorted by where they touch the ground, so an enemy
  // walking behind a tall tower is hidden by it.
  'units',
  'projectiles',
  // Health bars stay readable above every body, the boss's included.
  'healthBars',
  'effects',
  'overlay',
] as const;

export type LayerName = (typeof LAYERS)[number];

/**
 * Owns the container hierarchy. `world` holds every layer and is scaled to fit the viewport,
 * so game code always works in world pixels.
 */
export class SceneManager {
  readonly world = new Container({ label: 'world' });
  /** Screen-shake offset in world pixels, animated by effects. */
  readonly shake = { x: 0, y: 0 };
  private readonly layers: Record<LayerName, Container>;
  private baseX = 0;
  private baseY = 0;

  constructor(stage: Container) {
    this.layers = Object.fromEntries(
      LAYERS.map((name) => [name, new Container({ label: name })]),
    ) as Record<LayerName, Container>;
    for (const name of LAYERS) this.world.addChild(this.layers[name]);
    stage.addChild(this.world);
  }

  layer(name: LayerName): Container {
    return this.layers[name];
  }

  /**
   * Letterboxes the world of `worldWidth` × `worldHeight` into the screen.
   * `resolution` is device pixels per screen pixel; with it the scale snaps so one art pixel
   * covers a whole number of device pixels (see `pixelPerfectScale`).
   */
  fit(
    screenWidth: number,
    screenHeight: number,
    worldWidth: number,
    worldHeight: number,
    resolution = 1,
  ): void {
    const scale = pixelPerfectScale(
      Math.min(screenWidth / worldWidth, screenHeight / worldHeight),
      resolution,
    );
    this.world.scale.set(scale);
    // Whole device pixels, so the art grid lines up with the screen grid.
    this.baseX = Math.round(((screenWidth - worldWidth * scale) / 2) * resolution) / resolution;
    this.baseY = Math.round(((screenHeight - worldHeight * scale) / 2) * resolution) / resolution;
    this.applyShake();
  }

  applyShake(): void {
    const scale = this.world.scale.x;
    this.world.position.set(this.baseX + this.shake.x * scale, this.baseY + this.shake.y * scale);
  }
}
