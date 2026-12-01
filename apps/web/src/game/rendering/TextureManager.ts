import { Graphics, Rectangle, Texture, type Renderer } from 'pixi.js';
import { ANIMATIONS, type AnimationKey } from '../art/animations';
import { PIXEL_SCALE } from '../art/palette';
import { packAtlas, type Atlas, type PixelAnimation } from '../art/pixelArt';
import type { EnemyType } from '../config/enemies';

export type TextureKey = `enemy:${EnemyType}` | 'pixel' | 'spark' | 'ring';

const OUTLINE = { width: 3, color: 0x1e140c } as const;

/** Radius of the 'ring' texture; scale it by `radius / RING_RADIUS`. */
export const RING_RADIUS = 64;

/**
 * Generates every texture once and hands out shared references: the pixel-art atlas, plus
 * a few vector shapes for effects and the fallback art of enemies without pixel art.
 */
export class TextureManager {
  private readonly textures = new Map<TextureKey, Texture>();
  private readonly animations = new Map<AnimationKey, Texture[]>();
  private atlas: Texture | null = null;
  private readonly images: Texture[] = [];

  constructor(private readonly renderer: Renderer) {
    this.bakeAtlas();
    this.bake('pixel', new Graphics().rect(0, 0, 4, 4).fill(0xffffff));
    // Square specks: particles are pixels too.
    this.bake('spark', new Graphics().rect(-4, -4, 8, 8).fill(0xffffff));
    this.bake(
      'ring',
      new Graphics().circle(0, 0, RING_RADIUS).stroke({ width: 6, color: 0xffffff }),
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
    for (const image of this.images) image.destroy(true);
    this.images.length = 0;
  }

  /**
   * A one-off pixel-art image too big for the shared atlas (e.g. the map ground), upscaled
   * by `scale` with hard edges. Pass 1 and scale the sprite instead to keep a big image
   * small in memory. The manager owns it and frees it on destroy.
   */
  bakeImage(image: PixelAnimation, scale = PIXEL_SCALE): Texture {
    const atlas = packAtlas({ image }, scale, image.width * scale + 8);
    const base = canvasTexture(atlas);
    this.images.push(base);
    const [rect] = atlas.frames.image;
    return new Texture({
      source: base.source,
      frame: new Rectangle(rect!.x, rect!.y, rect!.width, rect!.height),
    });
  }

  /** Draws every pixel-art frame into one canvas sampled with hard (nearest) edges. */
  private bakeAtlas(): void {
    const atlas = packAtlas(ANIMATIONS, PIXEL_SCALE);
    this.atlas = canvasTexture(atlas);
    const { source } = this.atlas;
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

/** Uploads packed RGBA pixels as one texture sampled with hard (nearest) edges. */
function canvasTexture(atlas: Atlas<string>): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = atlas.width;
  canvas.height = atlas.height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas is not available');
  context.putImageData(new ImageData(atlas.pixels, atlas.width, atlas.height), 0, 0);
  const texture = Texture.from(canvas, true);
  texture.source.scaleMode = 'nearest';
  return texture;
}
