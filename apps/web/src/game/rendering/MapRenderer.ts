import { Container, Sprite } from 'pixi.js';
import type { GridPoint } from '@kd/shared';
import { decorLayout, groundRows, type Prop } from '../art/ground';
import { PALETTE, PIXEL_SCALE } from '../art/palette';
import { decodeFrame } from '../art/pixelArt';
import { hashString, seededRandom } from '../art/random';
import type { World } from '../core/World';
import type { MapSystem } from '../systems/MapSystem';
import type { TextureManager } from './TextureManager';

/** Art pixels per cell side. */
const ART_CELL = 16;
const CAVE_FPS = 6;
const FLAG_FPS = 3;
const CASTLE_FLASH_SECONDS = 0.12;

/**
 * The pixel-art map: one baked ground image (grass and path) with props, plus the animated cave
 * and castle. Props hide under towers and come back when a tower is sold, so they never
 * block building. Map art is seeded by the map id, so it looks the same every game.
 */
export class MapView {
  private readonly props = new Map<string, Sprite>();
  private readonly cave: Sprite | null;
  private readonly castle: Sprite | null;
  private readonly cleanups: (() => void)[] = [];
  private pendingCastleHit = false;
  private castleHitUntil = -1;

  constructor(
    private readonly map: MapSystem,
    private readonly textures: TextureManager,
    world: World,
    mapLayer: Container,
    unitsLayer: Container,
  ) {
    const size = map.cellSize;
    if (size !== ART_CELL * PIXEL_SCALE) {
      throw new Error(`Map art needs ${ART_CELL * PIXEL_SCALE}px cells, got ${size}`);
    }
    const random = seededRandom(hashString(map.config.id));
    const layout = {
      cols: map.cols,
      rows: map.rows,
      isPath: (cell: GridPoint) => map.isPathCell(cell),
      isInBounds: (cell: GridPoint) => map.isInBounds(cell),
    };
    // Baked at one texel per art pixel and scaled up here: 16× less memory, same look.
    const ground = new Sprite({
      texture: textures.bakeImage(decodeFrame(groundRows(layout, random), PALETTE, 'ground'), 1),
      label: 'ground',
    });
    ground.scale.set(PIXEL_SCALE);
    const props = new Container({ label: 'props' });
    mapLayer.addChild(ground, props);
    for (const prop of decorLayout(layout, random)) {
      this.props.set(`${prop.cell.col},${prop.cell.row}`, this.addProp(prop, props, unitsLayer));
    }

    const { waypoints } = map.config;
    this.cave = this.landmark(waypoints[0], 'cave', unitsLayer);
    this.castle = this.landmark(waypoints[waypoints.length - 1], 'castle', unitsLayer);

    this.cleanups.push(
      world.events.on('towerPlaced', ({ tower }) => this.setPropVisible(tower.cell, false)),
      world.events.on('towerSold', ({ tower }) => this.setPropVisible(tower.cell, true)),
      world.events.on('enemyReachedBase', () => {
        this.pendingCastleHit = true;
      }),
      world.events.on('reset', () => {
        this.pendingCastleHit = false;
        this.castleHitUntil = -1;
        for (const prop of this.props.values()) prop.visible = true;
      }),
    );
  }

  /** `time` is real seconds of unpaused rendering. */
  update(time: number): void {
    if (this.pendingCastleHit) {
      this.pendingCastleHit = false;
      this.castleHitUntil = time + CASTLE_FLASH_SECONDS;
    }
    if (this.cave) {
      const frames = this.textures.getFrames('cave');
      this.cave.texture = frames[Math.floor(time * CAVE_FPS) % frames.length]!;
    }
    if (this.castle) {
      const frames = this.textures.getFrames(
        time < this.castleHitUntil ? 'castle:flash' : 'castle',
      );
      this.castle.texture = frames[Math.floor(time * FLAG_FPS) % frames.length]!;
    }
  }

  /** The ground texture belongs to the TextureManager, which frees it. */
  destroy(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups.length = 0;
  }

  private addProp(prop: Prop, mapLayer: Container, unitsLayer: Container): Sprite {
    const size = this.map.cellSize;
    const x = prop.cell.col * size;
    const y = prop.cell.row * size;
    if (prop.kind === 'tree') {
      // Trees stand with the towers and enemies, so one built in the cell above stands
      // behind the crown.
      const tree = this.sprite('tree', x, y + size);
      tree.anchor.set(0, 1);
      tree.zIndex = y + size;
      unitsLayer.addChild(tree);
      return tree;
    }
    const sprite = this.sprite(
      `decor:${prop.kind}`,
      x + prop.dx * PIXEL_SCALE,
      y + prop.dy * PIXEL_SCALE,
    );
    if (prop.mirrored) {
      sprite.scale.x = -1;
      sprite.x += size;
    }
    mapLayer.addChild(sprite);
    return sprite;
  }

  private setPropVisible(cell: GridPoint, visible: boolean): void {
    const prop = this.props.get(`${cell.col},${cell.row}`);
    if (prop) prop.visible = visible;
  }

  /** The cave or castle on a path end, drawn with the units so enemies pass behind it. */
  private landmark(
    cell: GridPoint | undefined,
    key: 'cave' | 'castle',
    layer: Container,
  ): Sprite | null {
    if (!cell) return null;
    const size = this.map.cellSize;
    const bottom = (cell.row + 1) * size;
    const sprite = this.sprite(key, cell.col * size + size / 2, bottom);
    sprite.anchor.set(0.5, 1);
    // Just in front of an enemy standing in the same cell.
    sprite.zIndex = bottom + 1;
    layer.addChild(sprite);
    return sprite;
  }

  private sprite(key: Parameters<TextureManager['getFrames']>[0], x: number, y: number): Sprite {
    return new Sprite({ texture: this.textures.getFrames(key)[0]!, x, y });
  }
}
