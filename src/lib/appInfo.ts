import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

/**
 * Where "Send feedback" writes to. Null until there is a real support inbox;
 * while it is null the app hides the email button and shows only the FAQ.
 */
export const SUPPORT_EMAIL: string | null = null;

export function appVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

/** mailto: link with the version filled in, so bug reports say which build they came from. */
export function feedbackMailto(email: string, version: string, platform: string): string {
  const subject = encodeURIComponent('Almost Mine feedback');
  const body = encodeURIComponent(`\n\n---\nAlmost Mine ${version} (${platform})`);
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

/** Opens the mail app with a feedback email. Does nothing while there is no support inbox. */
export function openFeedback(): void {
  if (!SUPPORT_EMAIL) return;
  Linking.openURL(feedbackMailto(SUPPORT_EMAIL, appVersion(), Platform.OS)).catch(() => {});
}
