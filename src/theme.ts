// "Warm cream" theme: off-white and sand surfaces, deep petrol green actions,
// soft mint highlights, big bold numbers, very round cards and sheets.
// Older token names (blue, navy, soft...) are kept so every screen picks up the new look.
export const colors = {
  /** Sand page background (top of home, behind sheets). */
  bg: '#EFEAE2',
  /** Off-white sheet that slides over the sand. */
  sheet: '#FAF8F4',
  /** Pill buttons, rows and cards on sand. */
  tile: '#FBF9F6',
  /** Sand card sitting on the off-white sheet. */
  card: '#EDE7DE',
  ink: '#1D1C1A',
  sub: '#6F6A62',
  /** Main accent: deep petrol green. */
  blue: '#0C4F49',
  /** Text on petrol. */
  blueSub: '#B9DCD6',
  /** Darkest petrol, for primary buttons. */
  navy: '#0A3F3A',
  /** Brighter teal for avatars and small marks. */
  teal: '#17877A',
  /** Soft mint highlight cards. */
  mint: '#C4EEE8',
  soft: '#E6DFD4',
  line: '#E4DED4',
  photoBg: '#E3DDD3',
  /** "It's all yours" highlight. */
  done: '#C4EEE8',
  /** Live dot on petrol. */
  live: '#7FE3D3',
  /** Positive money pill. */
  plus: '#3E6B14',
  plusText: '#F2F9E8',
  /** Segmented control track. */
  track: '#E2D9CD',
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
