import { Application, Graphics } from 'pixi.js';
// PixiJS generates shader/uniform code with `new Function` by default, which a strict
// Content-Security-Policy (no 'unsafe-eval') blocks. This module swaps in eval-free versions.
import 'pixi.js/unsafe-eval';
import type { GridPoint } from '@kd/shared';
import type { Renderer } from '../core/GameEngine';
import type { Gameplay } from '../core/createGameplay';
import { TOWERS, type TowerType } from '../config/towers';
import type { EntityId } from '../entities/Entity';
import { SceneManager } from './SceneManager';
import { MapView } from './MapRenderer';
import { TextureManager } from './TextureManager';
import { EntityRenderer } from './EntityRenderer';
import { CellHighlight, type CellClickHandler } from './CellHighlight';
import { AnimationManager } from '../animations/AnimationManager';
import { EffectsRenderer } from '../effects/EffectsRenderer';

const PIXEL_FONT = '"Pixelify Sans"';

/** Longest real-time step fed to effects, so a background tab does not jump ahead. */
const MAX_EFFECT_DT = 0.1;

/**
 * PixiJS implementation of the engine's Renderer port.
 * The Pixi ticker is disabled: the engine's GameLoop decides when a frame is drawn.
 */
export class PixiRenderer implements Renderer {
  private readonly resizeObserver: ResizeObserver;
  private readonly entities: EntityRenderer;
  private readonly highlight: CellHighlight;
  private readonly animations = new AnimationManager();
  private readonly effects: EffectsRenderer;
  private readonly mapView: MapView;
  private lastFrameMs: number | null = null;
  /** Real seconds of unpaused rendering; drives sprite animation. */
  private animationTime = 0;
  private paused = false;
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
    this.mapView = new MapView(
      gameplay.map,
      textures,
      gameplay.world,
      scene.layer('map'),
      scene.layer('units'),
    );
    let effects: EffectsRenderer | null = null;
    this.entities = new EntityRenderer(gameplay.world, scene, textures, {
      towerShown: (view) => effects?.playBuild(view),
      released: (targets) => this.animations.killTweensOf(...targets),
    });
    effects = new EffectsRenderer(
      gameplay.world,
      gameplay.map,
      scene,
      textures,
      this.animations,
      this.entities,
    );
    this.effects = effects;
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
    // Floating numbers are drawn with the UI's pixel font; it must be loaded before Pixi
    // rasterises it, or the numbers fall back to a system font for the whole game.
    await document.fonts?.load(`700 18px ${PIXEL_FONT}`).catch(() => undefined);
    const app = new Application();
    await app.init({
      autoStart: false,
      antialias: true,
      // Snap sprites to whole screen pixels so pixel art stays crisp instead of shimmering.
      roundPixels: true,
      autoDensity: true,
      // Cap the pixel ratio: beyond 2 the fill-rate cost outweighs the sharpness gain.
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      background: 0x1d2b1a,
      width: host.clientWidth || 1,
      height: host.clientHeight || 1,
    });
    app.ticker.stop();
    host.appendChild(app.canvas);

    const scene = new SceneManager(app.stage);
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

  /** Converts a world position to viewport (client) coordinates, e.g. for pointer automation. */
  worldToClient(x: number, y: number): { x: number; y: number } {
    const point = this.scene.world.toGlobal({ x, y });
    const rect = this.app.canvas.getBoundingClientRect();
    return { x: rect.left + point.x, y: rect.top + point.y };
  }

  /** Freezes effects and sprite animation while the game is paused. */
  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  render(_alpha: number): void {
    if (this.destroyed) return;
    const now = performance.now();
    const dt =
      this.lastFrameMs === null ? 0 : Math.min((now - this.lastFrameMs) / 1000, MAX_EFFECT_DT);
    this.lastFrameMs = now;
    if (!this.paused) {
      this.animationTime += dt;
      this.animations.update(dt);
      this.effects.update(dt);
    }
    this.mapView.update(this.animationTime);
    this.entities.sync(this.animationTime);
    this.drawSelection();
    this.app.render();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resizeObserver.disconnect();
    this.effects.destroy();
    this.mapView.destroy();
    this.animations.destroy();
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
    this.scene.fit(width, height, map.width, map.height, this.app.renderer.resolution);
  }
}
