import type { World } from '../core/World';
import type { EconomyConfig } from '../config/economy';

/** The only place gold changes. Rewards arrive through world events. */
export class EconomySystem {
  private goldAmount: number;

  constructor(
    private readonly world: World,
    private readonly config: EconomyConfig,
  ) {
    this.goldAmount = config.startingGold;
    world.events.on('enemyKilled', ({ enemy }) => this.earn(enemy.reward));
    world.events.on('waveCompleted', ({ bonusGold }) => this.earn(bonusGold));
  }

  get gold(): number {
    return this.goldAmount;
  }

  get sellRefundRatio(): number {
    return this.config.sellRefundRatio;
  }

  canAfford(amount: number): boolean {
    return amount <= this.goldAmount;
  }

  /** Deducts `amount` if affordable; returns whether it was spent. */
  spend(amount: number): boolean {
    if (amount < 0) throw new RangeError('Cannot spend a negative amount');
    if (!this.canAfford(amount)) return false;
    this.change(-amount);
    return true;
  }

  earn(amount: number): void {
    if (amount < 0) throw new RangeError('Cannot earn a negative amount');
    if (amount > 0) this.change(amount);
  }

  /** Gold returned when selling something that cost `totalSpent`. */
  refundFor(totalSpent: number): number {
    return Math.floor(totalSpent * this.config.sellRefundRatio);
  }

  reset(): void {
    const delta = this.config.startingGold - this.goldAmount;
    this.goldAmount = this.config.startingGold;
    this.world.events.emit('goldChanged', { gold: this.goldAmount, delta });
  }

  private change(delta: number): void {
    this.goldAmount += delta;
    this.world.events.emit('goldChanged', { gold: this.goldAmount, delta });
  }
}
