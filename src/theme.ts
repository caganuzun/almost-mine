// Calm look: quiet background, one deep green, and a fresh green only where money is filling up.
// Two themes with the same names; screens read the current one with useColors() or themed styles (store/Theme.tsx).
// Older token names (blue, navy, soft...) are kept so every screen picks up the look.
const light = {
  bg: '#F6F7F5',
  sheet: '#FFFFFF',
  /** Cards and rows. */
  tile: '#FFFFFF',
  /** Quiet box on a sheet. */
  card: '#F2F4F1',
  ink: '#14211B',
  sub: '#59665F',
  /** Main accent: buttons, links, chosen things. */
  blue: '#14452F',
  /** Text and icons on the main accent. */
  onBlue: '#FFFFFF',
  blueSub: '#BFD3C7',
  /** Not paid for yet. */
  pale: '#8DA598',
  navy: '#14452F',
  teal: '#14452F',
  /** Chosen option. */
  mint: '#E1F2E8',
  soft: '#E9EEEA',
  line: '#E0E5E1',
  /** The part that is already paid for. */
  fill: '#157A48',
  onFill: '#FFFFFF',
  error: '#B3372B',
  photoBg: '#E9ECE9',
  /** Softens the part of a photo that is not paid for yet. */
  haze: 'rgba(255,255,255,0.28)',
  done: '#1FA463',
  live: '#1FA463',
  plus: '#14452F',
  plusText: '#FFFFFF',
  mintStrong: '#BDE7CE',
  tints: ['#E9EEEA'],
  night: '#0B0B0A',
  dark: '#14211B',
};

const dark: typeof light = {
  bg: '#0F2A20',
  sheet: '#0F2A20',
  tile: '#1A3B2E',
  card: '#1A3B2E',
  ink: '#F3F7F4',
  sub: '#A9BDB2',
  blue: '#A6EBC0',
  onBlue: '#0C2118',
  blueSub: '#A9BDB2',
  pale: '#5F8472',
  navy: '#1F4A38',
  teal: '#A6EBC0',
  mint: '#2A5743',
  soft: '#234839',
  line: '#2C4F40',
  fill: '#A6EBC0',
  onFill: '#0C2118',
  error: '#FFB4A6',
  photoBg: '#234839',
  haze: 'rgba(15,42,32,0.32)',
  done: '#A6EBC0',
  live: '#A6EBC0',
  plus: '#A6EBC0',
  plusText: '#0C2118',
  mintStrong: '#A6EBC0',
  tints: ['#234839'],
  night: '#0B0B0A',
  dark: '#0C2118',
};

export type Colors = typeof light;
export const themes = { light, dark };

export const fonts = {
  medium: 'HankenGrotesk_500Medium',
  semibold: 'HankenGrotesk_600SemiBold',
  bold: 'HankenGrotesk_600SemiBold',
  extrabold: 'HankenGrotesk_700Bold',
  /** Headings, prices and big buttons. */
  display: 'HankenGrotesk_600SemiBold',
};

export const radius = { tile: 18, photo: 22, button: 16, input: 12, sheet: 0 };
