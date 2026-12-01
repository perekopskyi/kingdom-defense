/** A unit of simulation logic advanced once per fixed step. */
export interface GameSystem {
  update(dtSeconds: number): void;
}
