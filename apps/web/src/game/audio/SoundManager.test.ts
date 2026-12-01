import { describe, expect, it, vi } from 'vitest';
import { SoundManager, type SoundOutput } from './SoundManager';
import { createTestGameplay } from '../testing/fixtures';

function setup() {
  let now = 0;
  const output: SoundOutput = { play: vi.fn() };
  const sound = new SoundManager(output, () => now);
  return { sound, output, advance: (ms: number) => (now += ms) };
}

describe('SoundManager', () => {
  it('plays through the output with the master volume applied', () => {
    const { sound, output } = setup();
    sound.volume = 0.5;
    sound.play('build', 0.8);
    expect(output.play).toHaveBeenCalledWith('build', 0.4);
  });

  it('throttles rapid repeats of the same sound but not different sounds', () => {
    const { sound, output, advance } = setup();
    expect(sound.play('arrow')).toBe(true);
    expect(sound.play('arrow')).toBe(false);
    expect(sound.play('bolt')).toBe(true);
    advance(100);
    expect(sound.play('arrow')).toBe(true);
    expect(output.play).toHaveBeenCalledTimes(3);
  });

  it('stays silent when disabled or at zero volume', () => {
    const { sound, output } = setup();
    sound.enabled = false;
    sound.play('victory');
    sound.enabled = true;
    sound.volume = 0;
    sound.play('victory');
    expect(output.play).not.toHaveBeenCalled();
  });

  it('maps game events to sounds and detaches cleanly', () => {
    const { sound, output } = setup();
    const gameplay = createTestGameplay();
    const detach = sound.attach(gameplay.world);

    gameplay.towers.place('cannon', { col: 2, row: 0 });
    gameplay.waves.startNextWave();
    expect(output.play).toHaveBeenCalledWith('build', expect.any(Number));
    expect(output.play).toHaveBeenCalledWith('waveStart', expect.any(Number));

    detach();
    vi.mocked(output.play).mockClear();
    gameplay.towers.place('archer', { col: 3, row: 0 });
    expect(output.play).not.toHaveBeenCalled();
  });
});
