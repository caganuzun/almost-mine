import { CELEBRATE_LINE, clampPct, fillDurationMs, makeConfetti, shouldCelebrate } from '../celebrate';

describe('fillDurationMs', () => {
  it('is 0 when nothing changes', () => expect(fillDurationMs(40, 40)).toBe(0));
  it('grows with the jump and is capped', () => {
    expect(fillDurationMs(40, 41)).toBe(462);
    expect(fillDurationMs(0, 50)).toBeGreaterThan(fillDurationMs(0, 10));
    expect(fillDurationMs(0, 100)).toBe(1400);
  });
  it('works downward too (after a spend)', () => expect(fillDurationMs(60, 50)).toBe(fillDurationMs(50, 60)));
});

describe('clampPct', () => {
  it('keeps values in 0..100', () => {
    expect(clampPct(-5)).toBe(0);
    expect(clampPct(140)).toBe(100);
    expect(clampPct(NaN)).toBe(0);
  });
});

describe('shouldCelebrate', () => {
  it('fires when the same item reaches 100', () => {
    expect(shouldCelebrate({ key: 'a', pct: 99 }, 'a', 100)).toBe(true);
  });
  it('does not fire on first render, even at 100', () => {
    expect(shouldCelebrate(null, 'a', 100)).toBe(false);
  });
  it('does not fire again while staying at 100', () => {
    expect(shouldCelebrate({ key: 'a', pct: 100 }, 'a', 100)).toBe(false);
  });
  it('does not fire when the next item takes the spot', () => {
    expect(shouldCelebrate({ key: 'a', pct: 40 }, 'b', 100)).toBe(false);
  });
  it('does not fire below 100', () => {
    expect(shouldCelebrate({ key: 'a', pct: 10 }, 'a', 99)).toBe(false);
  });
});

describe('makeConfetti', () => {
  it('is deterministic and in range', () => {
    const a = makeConfetti(30);
    expect(a).toEqual(makeConfetti(30));
    expect(a).toHaveLength(30);
    for (const p of a) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(1);
      expect(Math.abs(p.drift)).toBeLessThanOrEqual(1);
      expect(p.duration).toBeGreaterThanOrEqual(1300);
    }
  });
  it('handles zero', () => expect(makeConfetti(0)).toEqual([]));
});

it('uses the agreed line', () => expect(CELEBRATE_LINE).toBe("It's all yours!"));
