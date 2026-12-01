import type { Position } from '../components/Position';

/**
 * A polyline route in world space. Enemies store only the distance travelled;
 * their position is sampled from the path, which keeps movement exact and cheap.
 */
export class Path {
  readonly points: readonly Position[];
  /** cumulative[i] is the distance from the start to points[i]. */
  private readonly cumulative: readonly number[];
  readonly length: number;

  constructor(points: readonly Position[]) {
    if (points.length < 2) throw new Error('A path needs at least two points');
    this.points = points.map((p) => ({ x: p.x, y: p.y }));
    const cumulative = [0];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      cumulative.push(cumulative[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
    }
    this.cumulative = cumulative;
    this.length = cumulative[cumulative.length - 1]!;
  }

  get start(): Position {
    return this.points[0]!;
  }

  get end(): Position {
    return this.points[this.points.length - 1]!;
  }

  /**
   * Writes the position at `distance` into `out` (no allocation) and returns the index
   * of the segment it lies on. `hint` is the previous segment index, used as a search start.
   */
  sample(distance: number, out: Position, hint = 0): number {
    const lastSegment = this.points.length - 2;
    if (distance <= 0) {
      out.x = this.start.x;
      out.y = this.start.y;
      return 0;
    }
    if (distance >= this.length) {
      out.x = this.end.x;
      out.y = this.end.y;
      return lastSegment;
    }

    let i = Math.min(Math.max(hint, 0), lastSegment);
    while (i > 0 && this.cumulative[i]! > distance) i--;
    while (i < lastSegment && this.cumulative[i + 1]! < distance) i++;

    const a = this.points[i]!;
    const b = this.points[i + 1]!;
    const segmentLength = this.cumulative[i + 1]! - this.cumulative[i]!;
    const t = segmentLength === 0 ? 0 : (distance - this.cumulative[i]!) / segmentLength;
    out.x = a.x + (b.x - a.x) * t;
    out.y = a.y + (b.y - a.y) * t;
    return i;
  }
}
