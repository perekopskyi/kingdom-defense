import { Container, Sprite } from 'pixi.js';
import type { GridPoint } from '@kd/shared';
import { DECOR_KINDS } from '../art/animations';
import { groundRows } from '../art/ground';
import { PALETTE } from '../art/palette';
import { decodeFrame } from '../art/pixelArt';
import { hashString, seededRandom } from '../art/random';
import type { World } from '../core/World';
import type { MapSystem } from '../systems/MapSystem';
import type { TextureManager } from './TextureManager';

/** Share of grass cells that get a small prop, and of those that get a tree instead. */
const DECOR_CHANCE = 0.28;
const TREE_CHANCE = 0.06;
/** Largest nudge of a prop inside its cell, in world pixels (whole art pixels). */
const DECOR_JITTER = 12;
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
    const random = seededRandom(hashString(map.config.id));
    const layout = {
      cols: map.cols,
      rows: map.rows,
      isPath: (cell: GridPoint) => map.isPathCell(cell),
      isInBounds: (cell: GridPoint) => map.isInBounds(cell),
    };
    const ground = textures.bakeImage(decodeFrame(groundRows(layout, random), PALETTE, 'ground'));
    const props = new Container({ label: 'props' });
    mapLayer.addChild(new Sprite({ texture: ground, label: 'ground' }), props);
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        const cell = { col, row };
        if (!map.isPathCell(cell)) this.placeProp(cell, random, props);
      }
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

  private placeProp(cell: GridPoint, random: () => number, layer: Container): void {
    const roll = random();
    if (roll >= DECOR_CHANCE) return;
    const size = this.map.cellSize;
    const above = { col: cell.col, row: cell.row - 1 };
    // A tree's crown fills the cell above, so never over the path or off the map.
    const tree = roll < TREE_CHANCE && this.map.isInBounds(above) && !this.map.isPathCell(above);
    let prop: Sprite;
    if (tree) {
      prop = this.sprite('tree', cell.col * size, (cell.row + 1) * size);
      prop.anchor.set(0, 1);
    } else {
      const kind = DECOR_KINDS[Math.floor(random() * DECOR_KINDS.length)]!;
      const nudge = () => Math.round((random() * 2 - 1) * (DECOR_JITTER / 4)) * 4;
      prop = this.sprite(`decor:${kind}`, cell.col * size + nudge(), cell.row * size + nudge());
      if (random() < 0.5) {
        // Mirror for variety, keeping it in its cell.
        prop.scale.x = -1;
        prop.x += size;
      }
    }
    this.props.set(`${cell.col},${cell.row}`, prop);
    layer.addChild(prop);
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
