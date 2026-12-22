import { progressLine } from '../copy';

const BANNED = /late|wast|over budget|behind|failed/i;

describe('progressLine', () => {
  it('stays positive at every level', () => {
    for (let p = 0; p <= 100; p += 5) expect(progressLine(p, 'Shoes', null)).not.toMatch(BANNED);
  });
  it('mentions the spend kindly and the true percent', () =>
    expect(progressLine(47, 'Shoes', 'Pizza')).toBe('Pizza looked good on you. Shoes is still 47% yours.'));
  it('does not call rent a treat', () =>
    expect(progressLine(47, 'Shoes', 'Rent')).toBe('All taken care of. Shoes is still 47% yours.'));
  it('celebrates when paid', () => expect(progressLine(100, 'Shoes', null)).toBe('Paid for. It is yours!'));
});
