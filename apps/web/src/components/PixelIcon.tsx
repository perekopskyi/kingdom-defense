import { useMemo } from 'react';
import { PALETTE } from '../game/art/palette';
import { TRANSPARENT, type FrameRows } from '../game/art/pixelArt';

interface Props {
  rows: FrameRows;
  /** CSS pixels per art pixel. */
  scale?: number;
  className?: string;
}

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/**
 * Pixel art from the game's palette rows as a crisp SVG, so interface icons and tower
 * thumbnails share one style with the canvas. Decorative: hidden from screen readers.
 */
export function PixelIcon({ rows, scale = 2, className }: Props) {
  const runs = useMemo(() => {
    const out: { x: number; y: number; width: number; color: string }[] = [];
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const char = row[x]!;
        let end = x + 1;
        while (end < row.length && row[end] === char) end++;
        const color = PALETTE[char as keyof typeof PALETTE];
        if (char !== TRANSPARENT && color !== undefined) {
          out.push({ x, y, width: end - x, color: hex(color) });
        }
        x = end;
      }
    });
    return out;
  }, [rows]);

  const width = rows[0]?.length ?? 0;
  return (
    <svg
      className={className ? `pixel-icon ${className}` : 'pixel-icon'}
      width={width * scale}
      height={rows.length * scale}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {runs.map((run) => (
        <rect
          key={`${run.x},${run.y}`}
          x={run.x}
          y={run.y}
          width={run.width}
          height={1}
          fill={run.color}
        />
      ))}
    </svg>
  );
}
