import { CARD_EXPORT, CARD_H, CARD_W, shareHeadline, workHoursFor } from '../shareCard';

const pay = { hourlyCents: 2000, sharePct: 20 }; // $4/hr to wants

describe('workHoursFor', () => {
  it('turns the price into work hours at the wants rate', () => {
    expect(workHoursFor(12000, pay)).toBe(30);
  });
  it('rounds to the nearest hour', () => {
    expect(workHoursFor(9100, pay)).toBe(23); // 22.75
    expect(workHoursFor(9000, pay)).toBe(23); // 22.5
  });
  it('returns 0 for less than an hour', () => {
    expect(workHoursFor(300, pay)).toBe(0);
  });
  it('returns null without pay or price', () => {
    expect(workHoursFor(12000, { hourlyCents: 0, sharePct: 20 })).toBeNull();
    expect(workHoursFor(0, pay)).toBeNull();
  });
});

describe('shareHeadline', () => {
  it('says the hours', () => {
    expect(shareHeadline(23)).toBe('I worked 23 hours for this.');
    expect(shareHeadline(1)).toBe('I worked 1 hour for this.');
    expect(shareHeadline(1200)).toBe('I worked 1,200 hours for this.');
  });
  it('handles short and unknown', () => {
    expect(shareHeadline(0)).toBe('I worked under an hour for this.');
    expect(shareHeadline(null)).toBe("It's all mine.");
  });
});

it('exports a 9:16 story image', () => {
  expect(CARD_W / CARD_H).toBeCloseTo(9 / 16);
  expect(CARD_EXPORT.width / CARD_EXPORT.height).toBeCloseTo(9 / 16);
});
