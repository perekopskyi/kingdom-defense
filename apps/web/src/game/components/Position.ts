/** World-space position in pixels. */
export interface Position {
  x: number;
  y: number;
}

export function distanceSq(a: Position, b: Position): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
