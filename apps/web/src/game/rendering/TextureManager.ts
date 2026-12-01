import { Graphics, Rectangle, Texture, type Renderer } from 'pixi.js';
import { ANIMATIONS, type AnimationKey } from '../art/animations';
import { PIXEL_SCALE } from '../art/palette';
import { packAtlas } from '../art/pixelArt';
import type { EnemyType } from '../config/enemies';
import type { ProjectileVisual, TowerType } from '../config/towers';

export type TextureKey =
  | `enemy:${EnemyType}`
  | `tower:${TowerType}`
  | `projectile:${ProjectileVisual}`
  | 'pixel'
  | 'pip'
  | 'spark'
  | 'ring';

const OUTLINE = { width: 3, color: 0x1e140c } as const;

/** Radius of the 'ring' texture; scale it by `radius / RING_RADIUS`. */
export const RING_RADIUS = 64;

/**
 * Generates every texture once from vector shapes and hands out shared references.
 * Placeholder art until real sprite sheets are added in Phase 4.
 */
export class TextureManager {
  private readonly textures = new Map<TextureKey, Texture>();
  private readonly animations = new Map<AnimationKey, Texture[]>();
  private atlas: Texture | null = null;

  constructor(private readonly renderer: Renderer) {
    this.bakeAtlas();
    this.bake('pixel', new Graphics().rect(0, 0, 4, 4).fill(0xffffff));
    this.bake(
      'spark',
      new Graphics()
        .circle(0, 0, 6)
        .fill({ color: 0xffffff, alpha: 0.35 })
        .circle(0, 0, 3.5)
        .fill(0xffffff),
    );
    this.bake(
      'ring',
      new Graphics().circle(0, 0, RING_RADIUS).stroke({ width: 6, color: 0xffffff }),
    );
    this.bake(
      'pip',
      new Graphics().circle(0, 0, 3).fill(0xffd76a).stroke({ width: 1, color: 0x3d2a18 }),
    );

    this.bake('enemy:basic', creature(18, 0x8a2b2b));
    this.bake('enemy:fast', creature(13, 0xd07a2a));
    this.bake(
      'enemy:tank',
      new Graphics()
        .roundRect(-22, -22, 44, 44, 10)
        .fill(0x5b5f66)
        .stroke(OUTLINE)
        .rect(-14, -6, 28, 6)
        .fill(0x2c2f33)
        .circle(-7, -10, 3)
        .fill(0xff5b5b)
        .circle(7, -10, 3)
        .fill(0xff5b5b),
    );
    this.bake(
      'enemy:flying',
      new Graphics()
        .ellipse(0, 18, 14, 5)
        .fill({ color: 0x000000, alpha: 0.25 })
        .poly([-26, -4, -8, -12, -8, 4])
        .fill(0x5a3d8a)
        .poly([26, -4, 8, -12, 8, 4])
        .fill(0x5a3d8a)
        .circle(0, -4, 11)
        .fill(0x7c55c0)
        .stroke(OUTLINE)
        .circle(-4, -6, 2)
        .fill(0xfff2a8)
        .circle(4, -6, 2)
        .fill(0xfff2a8),
    );
    this.bake(
      'enemy:boss',
      new Graphics()
        .circle(0, 0, 32)
        .fill(0x4a1010)
        .stroke({ width: 4, color: 0x1a0505 })
        .poly([-22, -22, -14, -40, -6, -26, 0, -42, 6, -26, 14, -40, 22, -22])
        .fill(0xe0b44c)
        .circle(-11, -4, 5)
        .fill(0xffcf4a)
        .circle(11, -4, 5)
        .fill(0xffcf4a),
    );

    this.bake(
      'tower:archer',
      tower(0x7a5a3a, (g) => g.rect(-2, -20, 4, 16).fill(0x3d2a18)),
    );
    this.bake(
      'tower:cannon',
      tower(0x55595f, (g) => g.circle(0, 0, 9).fill(0x1f2124).rect(-4, -22, 8, 14).fill(0x1f2124)),
    );
    this.bake(
      'tower:mage',
      tower(0x3d4f8a, (g) => g.poly([0, -16, 10, 8, -10, 8]).fill(0x9fc2ff)),
    );
    this.bake(
      'tower:poison',
      tower(0x3f6b2f, (g) => g.circle(0, 2, 9).fill(0x9dff5a).circle(0, -10, 4).fill(0x9dff5a)),
    );

    this.bake(
      'projectile:arrow',
      new Graphics().rect(-8, -1.5, 16, 3).fill(0xf5e6c8).poly([8, -4, 14, 0, 8, 4]).fill(0xd0d0d0),
    );
    this.bake(
      'projectile:cannonball',
      new Graphics().circle(0, 0, 6).fill(0x1f2124).stroke({ width: 2, color: 0x6b6f75 }),
    );
    this.bake(
      'projectile:bolt',
      new Graphics()
        .circle(0, 0, 7)
        .fill({ color: 0x9fc2ff, alpha: 0.5 })
        .circle(0, 0, 4)
        .fill(0xffffff),
    );
    this.bake(
      'projectile:venom',
      new Graphics().circle(0, 0, 5).fill(0x9dff5a).stroke({ width: 1.5, color: 0x2c5a1a }),
    );
  }

  get(key: TextureKey): Texture {
    const texture = this.textures.get(key);
    if (!texture) throw new Error(`Unknown texture: ${key}`);
    return texture;
  }

  /** Frames of a pixel-art animation, in order. */
  getFrames(key: AnimationKey): readonly Texture[] {
    const frames = this.animations.get(key);
    if (!frames) throw new Error(`Unknown animation: ${key}`);
    return frames;
  }

  destroy(): void {
    for (const texture of this.textures.values()) texture.destroy(true);
    this.textures.clear();
    for (const frames of this.animations.values()) {
      for (const frame of frames) frame.destroy(false);
    }
    this.animations.clear();
    this.atlas?.destroy(true);
    this.atlas = null;
  }

  /** Draws every pixel-art frame into one canvas sampled with hard (nearest) edges. */
  private bakeAtlas(): void {
    const atlas = packAtlas(ANIMATIONS, PIXEL_SCALE);
    const canvas = document.createElement('canvas');
    canvas.width = atlas.width;
    canvas.height = atlas.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas is not available');
    context.putImageData(new ImageData(atlas.pixels, atlas.width, atlas.height), 0, 0);

    this.atlas = Texture.from(canvas, true);
    const { source } = this.atlas;
    source.scaleMode = 'nearest';
    for (const key of Object.keys(atlas.frames) as AnimationKey[]) {
      this.animations.set(
        key,
        atlas.frames[key].map(
          (rect) =>
            new Texture({ source, frame: new Rectangle(rect.x, rect.y, rect.width, rect.height) }),
        ),
      );
    }
  }

  private bake(key: TextureKey, graphics: Graphics): void {
    this.textures.set(key, this.renderer.generateTexture({ target: graphics, antialias: true }));
    graphics.destroy();
  }
}

function creature(radius: number, color: number): Graphics {
  const eye = radius / 5;
  return new Graphics()
    .circle(0, 0, radius)
    .fill(color)
    .stroke(OUTLINE)
    .circle(-radius / 3, -radius / 4, eye)
    .fill(0xffe0a0)
    .circle(radius / 3, -radius / 4, eye)
    .fill(0xffe0a0);
}

function tower(color: number, decorate: (g: Graphics) => Graphics): Graphics {
  const g = new Graphics()
    .roundRect(-24, -24, 48, 48, 8)
    .fill(color)
    .stroke(OUTLINE)
    .circle(0, 0, 14)
    .fill({ color: 0xffffff, alpha: 0.15 });
  return decorate(g);
}
