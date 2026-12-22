import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

/**
 * The public support inbox. "Send feedback" writes to it and the privacy policy lists it.
 */
export const SUPPORT_EMAIL = 'almostmine.app@gmail.com';

export function appVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

/** mailto: link with the version filled in, so bug reports say which build they came from. */
export function feedbackMailto(email: string, version: string, platform: string): string {
  const subject = encodeURIComponent('Almost Mine feedback');
  const body = encodeURIComponent(`\n\n---\nAlmost Mine ${version} (${platform})`);
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

/** Opens the mail app with a feedback email. */
export function openFeedback(): void {
  Linking.openURL(feedbackMailto(SUPPORT_EMAIL, appVersion(), Platform.OS)).catch(() => {});
}
