/** Follow the phone, or always one of the two. */
export type ThemeChoice = 'auto' | 'light' | 'dark';

export const THEME_CHOICES: ThemeChoice[] = ['auto', 'light', 'dark'];

export function readThemeChoice(raw: string | null): ThemeChoice {
  return THEME_CHOICES.find((c) => c === raw) ?? 'auto';
}

export function themeFor(choice: ThemeChoice, phone: string | null | undefined): 'light' | 'dark' {
  if (choice !== 'auto') return choice;
  return phone === 'dark' ? 'dark' : 'light';
}
