import { Graphics, type Renderer, type Texture } from 'pixi.js';

export type TextureKey = 'enemy:basic' | 'tower:archer' | 'projectile:arrow' | 'pixel';

/**
 * Generates every texture once from vector shapes and hands out shared references.
 * Placeholder art until real sprite sheets are added in Phase 4.
 */
export class TextureManager {
  private readonly textures = new Map<TextureKey, Texture>();

  constructor(private readonly renderer: Renderer) {
    this.bake('pixel', new Graphics().rect(0, 0, 4, 4).fill(0xffffff));
    this.bake(
      'enemy:basic',
      new Graphics()
        .circle(0, 0, 18)
        .fill(0x8a2b2b)
        .stroke({ width: 3, color: 0x3a0f0f })
        .circle(-6, -4, 3)
        .fill(0xffe0a0)
        .circle(6, -4, 3)
        .fill(0xffe0a0),
    );
    this.bake(
      'tower:archer',
      new Graphics()
        .roundRect(-24, -24, 48, 48, 8)
        .fill(0x7a5a3a)
        .stroke({ width: 3, color: 0x3d2a18 })
        .circle(0, 0, 12)
        .fill(0xc9a46a)
        .rect(-2, -22, 4, 14)
        .fill(0x3d2a18),
    );
    this.bake(
      'projectile:arrow',
      new Graphics().rect(-8, -1.5, 16, 3).fill(0xf5e6c8).poly([8, -4, 14, 0, 8, 4]).fill(0xd0d0d0),
    );
  }

  get(key: TextureKey): Texture {
    const texture = this.textures.get(key);
    if (!texture) throw new Error(`Unknown texture: ${key}`);
    return texture;
  }

  destroy(): void {
    for (const texture of this.textures.values()) texture.destroy(true);
    this.textures.clear();
  }

  private bake(key: TextureKey, graphics: Graphics): void {
    this.textures.set(key, this.renderer.generateTexture({ target: graphics, antialias: true }));
    graphics.destroy();
  }
}
