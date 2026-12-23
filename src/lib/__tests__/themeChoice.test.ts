import { themes } from '../../theme';
import { readThemeChoice, themeFor } from '../themeChoice';

test('follows the phone until someone picks a theme', () => {
  expect(themeFor('auto', 'dark')).toBe('dark');
  expect(themeFor('auto', 'light')).toBe('light');
  expect(themeFor('auto', null)).toBe('light');
  expect(themeFor('light', 'dark')).toBe('light');
  expect(themeFor('dark', 'light')).toBe('dark');
});

test('an unknown saved value falls back to the phone', () => {
  expect(readThemeChoice(null)).toBe('auto');
  expect(readThemeChoice('blue')).toBe('auto');
  expect(readThemeChoice('dark')).toBe('dark');
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test.each(['light', 'dark'] as const)('text is readable in the %s theme', (name) => {
  const c = themes[name];
  for (const bg of [c.bg, c.sheet, c.tile, c.card]) {
    for (const text of [c.ink, c.sub, c.blue, c.error]) expect(contrast(text, bg)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(c.onBlue, c.blue)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.onFill, c.fill)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.ink, c.mint)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.blueSub, c.navy)).toBeGreaterThanOrEqual(4.5);
});
