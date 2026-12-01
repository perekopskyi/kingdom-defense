/**
 * Pixel art described as text: each row is a string, each character a palette entry.
 * Everything here is pure data processing (no DOM), so it runs in unit tests.
 */

/** Character used for a transparent pixel in every palette. */
export const TRANSPARENT = '.';

/** Maps a single character to a 0xRRGGBB colour. */
export type Palette = Readonly<Record<string, number>>;

/** One frame as rows of palette characters, all of the same length. */
export type FrameRows = readonly string[];

/** An animation: frames of identical size, decoded to RGBA. */
export interface PixelAnimation {
  readonly width: number;
  readonly height: number;
  /** First row that has an opaque pixel in any frame; `height` when all are empty. */
  readonly opaqueTop: number;
  /** RGBA bytes per frame, `width * height * 4` long. */
  readonly frames: readonly Uint8ClampedArray[];
}

/** Decodes one frame. Throws with the offending row/column when the art is malformed. */
export function decodeFrame(rows: FrameRows, palette: Palette, label = 'frame'): PixelAnimation {
  const height = rows.length;
  if (height === 0) throw new Error(`${label}: frame has no rows`);
  const width = rows[0]!.length;
  if (width === 0) throw new Error(`${label}: frame has empty rows`);

  const data = new Uint8ClampedArray(width * height * 4);
  rows.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(`${label}: row ${y} is ${row.length} wide, expected ${width}`);
    }
    for (let x = 0; x < width; x++) {
      const char = row[x]!;
      if (char === TRANSPARENT) continue;
      const color = palette[char];
      if (color === undefined) {
        throw new Error(`${label}: unknown palette character '${char}' at row ${y}, column ${x}`);
      }
      const i = (y * width + x) * 4;
      data[i] = (color >> 16) & 0xff;
      data[i + 1] = (color >> 8) & 0xff;
      data[i + 2] = color & 0xff;
      data[i + 3] = 0xff;
    }
  });
  const firstOpaque = rows.findIndex((row) => [...row].some((char) => char !== TRANSPARENT));
  return { width, height, opaqueTop: firstOpaque === -1 ? height : firstOpaque, frames: [data] };
}

/** Decodes every frame of an animation and checks they share one size. */
export function decodeAnimation(
  frames: readonly FrameRows[],
  palette: Palette,
  label = 'animation',
): PixelAnimation {
  if (frames.length === 0) throw new Error(`${label}: animation has no frames`);
  const decoded = frames.map((rows, i) => decodeFrame(rows, palette, `${label} frame ${i}`));
  const { width, height } = decoded[0]!;
  decoded.forEach((frame, i) => {
    if (frame.width !== width || frame.height !== height) {
      throw new Error(
        `${label}: frame ${i} is ${frame.width}x${frame.height}, expected ${width}x${height}`,
      );
    }
  });
  return {
    width,
    height,
    opaqueTop: Math.min(...decoded.map((frame) => frame.opaqueTop)),
    frames: decoded.map((frame) => frame.frames[0]!),
  };
}

/** Where one frame sits in the atlas, in atlas pixels (already scaled). */
export interface AtlasRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Atlas<K extends string> {
  readonly width: number;
  readonly height: number;
  /** RGBA bytes of the whole atlas. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
  readonly frames: Readonly<Record<K, readonly AtlasRect[]>>;
}

/** Gap between frames so filtering never bleeds a neighbour in. */
const PADDING = 2;

/**
 * Packs animations into one RGBA image, upscaling every art pixel to `scale`×`scale`
 * (nearest neighbour). Rows are filled left to right up to `maxWidth`.
 */
export function packAtlas<K extends string>(
  animations: Readonly<Record<K, PixelAnimation>>,
  scale: number,
  maxWidth = 2048,
): Atlas<K> {
  if (!Number.isInteger(scale) || scale < 1) throw new Error(`Invalid atlas scale ${scale}`);

  const placements: {
    key: K;
    rect: AtlasRect;
    data: Uint8ClampedArray;
    /** Frame width in art pixels. */
    artWidth: number;
  }[] = [];
  let x = PADDING;
  let y = PADDING;
  let rowHeight = 0;
  let width = 0;

  for (const key of Object.keys(animations) as K[]) {
    const animation = animations[key];
    const w = animation.width * scale;
    const h = animation.height * scale;
    if (w + 2 * PADDING > maxWidth) throw new Error(`${key}: frame wider than the atlas`);
    for (const data of animation.frames) {
      if (x + w + PADDING > maxWidth) {
        x = PADDING;
        y += rowHeight + PADDING;
        rowHeight = 0;
      }
      placements.push({
        key,
        rect: { x, y, width: w, height: h },
        data,
        artWidth: animation.width,
      });
      x += w + PADDING;
      rowHeight = Math.max(rowHeight, h);
      width = Math.max(width, x);
    }
  }
  const height = y + rowHeight + PADDING;

  const pixels = new Uint8ClampedArray(width * height * 4);
  const frames = {} as Record<K, AtlasRect[]>;
  for (const { key, rect, data, artWidth } of placements) {
    (frames[key] ??= []).push(rect);
    const artHeight = rect.height / scale;
    for (let sy = 0; sy < artHeight; sy++) {
      for (let sx = 0; sx < artWidth; sx++) {
        const src = (sy * artWidth + sx) * 4;
        if (data[src + 3] === 0) continue;
        for (let dy = 0; dy < scale; dy++) {
          const rowStart = ((rect.y + sy * scale + dy) * width + rect.x + sx * scale) * 4;
          for (let dx = 0; dx < scale; dx++) {
            pixels.set(data.subarray(src, src + 4), rowStart + dx * 4);
          }
        }
      }
    }
  }
  return { width, height, pixels, frames };
}
