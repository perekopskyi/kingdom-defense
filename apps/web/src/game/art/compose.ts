import { TRANSPARENT, type FrameRows } from './pixelArt';

/** Joins row blocks top to bottom, e.g. a body and a pair of legs. */
export function stack(...parts: FrameRows[]): string[] {
  return parts.flat();
}

/** Returns a copy with `text` written over row `row` starting at column `col`. */
export function patch(rows: FrameRows, row: number, col: number, text: string): string[] {
  const out = [...rows];
  const line = out[row];
  if (line === undefined) throw new Error(`patch: no row ${row}`);
  if (col < 0 || col + text.length > line.length) {
    throw new Error(`patch: '${text}' at column ${col} does not fit row ${row}`);
  }
  out[row] = line.slice(0, col) + text + line.slice(col + text.length);
  return out;
}

/** Moves the art up by `by` rows (down when negative), keeping the frame size. */
export function shift(rows: FrameRows, by: number): string[] {
  const blank = TRANSPARENT.repeat(rows[0]?.length ?? 0);
  if (by >= 0) return [...rows.slice(by), ...Array<string>(Math.min(by, rows.length)).fill(blank)];
  return [...Array<string>(Math.min(-by, rows.length)).fill(blank), ...rows.slice(0, by)];
}

/** Mirrors the art left to right. */
export function mirror(rows: FrameRows): string[] {
  return rows.map((row) => [...row].reverse().join(''));
}

/**
 * Squashes the art to `height` rows by dropping rows evenly, anchored to the bottom edge,
 * so a sprite can "flatten" without redrawing it.
 */
export function squash(rows: FrameRows, height: number): string[] {
  if (height < 1 || height > rows.length) throw new Error(`squash: invalid height ${height}`);
  const blank = TRANSPARENT.repeat(rows[0]?.length ?? 0);
  const kept = Array.from(
    { length: height },
    (_, i) => rows[Math.floor(((i + 0.5) * rows.length) / height)]!,
  );
  return [...Array<string>(rows.length - height).fill(blank), ...kept];
}

/** Doubles the art in both directions, e.g. to reuse a 16×16 effect on a 32×32 sprite. */
export function scale2(rows: FrameRows): string[] {
  return rows.flatMap((row) => {
    const wide = [...row].map((char) => char + char).join('');
    return [wide, wide];
  });
}

/** Draws `top` over `base` at (`row`, `col`); transparent pixels of `top` let `base` show. */
export function overlay(base: FrameRows, top: FrameRows, row = 0, col = 0): string[] {
  return base.map((line, y) => {
    const over = top[y - row];
    if (over === undefined) return line;
    if (col < 0 || col + over.length > line.length) {
      throw new Error(`overlay: row ${y - row} does not fit at column ${col}`);
    }
    return [...line]
      .map((char, x) => {
        const o = over[x - col];
        return o === undefined || o === TRANSPARENT ? char : o;
      })
      .join('');
  });
}

/** White silhouette that keeps the outline: the classic hit flash. */
export function silhouette(rows: FrameRows, outline = 'k', fill = 'w'): string[] {
  return rows.map((row) =>
    [...row].map((char) => (char === TRANSPARENT || char === outline ? char : fill)).join(''),
  );
}

/** Rotates the art a quarter turn clockwise. */
export function rotate(rows: FrameRows): string[] {
  const height = rows.length;
  const width = rows[0]?.length ?? 0;
  return Array.from({ length: width }, (_, x) =>
    Array.from({ length: height }, (_, y) => rows[height - 1 - y]![x]!).join(''),
  );
}
