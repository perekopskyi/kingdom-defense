import { Container } from 'pixi.js';

/** Layer order from the specification, bottom to top. */
export const LAYERS = [
  'background',
  'map',
  'towers',
  'enemies',
  'projectiles',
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
  private readonly layers: Record<LayerName, Container>;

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

  /** Letterboxes the world of `worldWidth` × `worldHeight` into the screen. */
  fit(screenWidth: number, screenHeight: number, worldWidth: number, worldHeight: number): void {
    const scale = Math.min(screenWidth / worldWidth, screenHeight / worldHeight);
    this.world.scale.set(scale);
    this.world.position.set(
      (screenWidth - worldWidth * scale) / 2,
      (screenHeight - worldHeight * scale) / 2,
    );
  }
}
