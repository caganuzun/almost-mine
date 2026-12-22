// "Price tag" look: shelf-tag yellow pages, white paper, bottle green ink and a red stamp.
// Condensed sign lettering for headings and numbers. Small corners, no shadows, no gradients.
// Older token names (blue, navy, soft...) are kept so every screen picks up the look.
export const colors = {
  /** Shelf-tag yellow behind the main screens. */
  bg: '#FFC833',
  /** White paper for the pages that slide up. */
  sheet: '#FFFFFF',
  /** White cards and rows on yellow. */
  tile: '#FFFFFF',
  /** Quiet box on white paper. */
  card: '#F1F3EE',
  ink: '#10231F',
  /** Secondary text; readable on white and on yellow. */
  sub: '#4A554F',
  /** Main accent: bottle green ink. */
  blue: '#003B37',
  /** Text on green. */
  blueSub: '#BFDCD0',
  navy: '#003B37',
  teal: '#003B37',
  /** Chosen option. */
  mint: '#FFC833',
  soft: '#FFE39A',
  line: '#D9DDD5',
  /** The red stamp and the running clock. */
  stamp: '#D93A20',
  /** Marks the box that still needs something. */
  error: '#C2311A',
  photoBg: '#E4E7E0',
  done: '#FFC833',
  live: '#FFC833',
  /** Positive money. */
  plus: '#003B37',
  plusText: '#FFFFFF',
  mintStrong: '#FFC833',
  /** Thumbnails of things without a photo. */
  tints: ['#FFFFFF'],
  night: '#0B0B0A',
  dark: '#10231F',
};

export const fonts = {
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  extrabold: 'Barlow_800ExtraBold',
  /** Sign lettering: headings, prices and big buttons. */
  display: 'BarlowCondensed_800ExtraBold',
};

export const radius = { tile: 10, photo: 12, button: 10, input: 8, sheet: 0 };
