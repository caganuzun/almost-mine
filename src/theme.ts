// "Warm cream" theme: off-white and sand surfaces, deep petrol green actions,
// soft mint highlights, big bold numbers, very round cards and sheets.
// Older token names (blue, navy, soft...) are kept so every screen picks up the new look.
export const colors = {
  /** Sand page background (top of home, behind sheets). */
  bg: '#ECE7E0',
  /** Off-white sheet that slides over the sand. */
  sheet: '#FAF8F4',
  /** Pill buttons, rows and cards on sand. */
  tile: '#FFFEFA',
  /** Sand card sitting on the off-white sheet. */
  card: '#F2ECE7',
  ink: '#1D1C1A',
  sub: '#6F6A62',
  /** Main accent: deep petrol green. */
  blue: '#003B37',
  /** Text on petrol. */
  blueSub: '#B9DCD6',
  /** Darkest petrol, for primary buttons. */
  navy: '#003B37',
  /** Brighter teal for avatars and small marks. */
  teal: '#098178',
  /** Soft mint highlight cards. */
  mint: '#C6F2EE',
  soft: '#E6DED5',
  line: '#E4DED4',
  /** Marks the box that still needs something. */
  error: '#B5432A',
  photoBg: '#E3DDD3',
  /** "It's all yours" highlight. */
  done: '#C6F2EE',
  /** Live dot on petrol. */
  live: '#7FE3D3',
  /** Positive money pill. */
  plus: '#3A6209',
  plusText: '#F2F9E8',
  /** Bright mint for buttons on dark cards. */
  mintStrong: '#79DBDC',
  /** Pastel tile tints for the item strip. */
  tints: ['#C6F2EE', '#E7F5FF', '#F2E6D3', '#E6DED5'],
  /** Near-black behind stacked panels. */
  night: '#0B0B0A',
  /** Dark promo card. */
  dark: '#262624',
};

export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const radius = { tile: 26, photo: 32, button: 999, input: 16, sheet: 40 };

/** Soft floating shadow for pill buttons and the bottom bar. */
export const lift = {
  shadowColor: '#3B2F1E',
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;
