import { Platform } from 'react-native';

// Where the website is open. It matters twice: Safari erases a site nobody touched for 7 days unless it
// is on the Home Screen, and the browsers inside apps like TikTok keep their own storage and block Google sign-in.

export type Place = {
  phone: 'iphone' | 'android' | null;
  /** Inside another app, not a real browser. */
  inApp: boolean;
  /** Opened from the Home Screen. */
  installed: boolean;
};

const APPS = /\b(Instagram|FBAN|FBAV|FB_IAB|Snapchat|Pinterest|LinkedInApp)\b|musical_ly|BytedanceWebview|TikTok|trill_/i;

export function readPlace(ua: string, installed: boolean): Place {
  const phone = /iPhone|iPod/.test(ua) ? 'iphone' : /Android/.test(ua) ? 'android' : null;
  // Real iPhone browsers all say Safari; Android's built-in web view says "wv".
  const bare = (phone === 'iphone' && !/Safari\//.test(ua)) || (phone === 'android' && /;\s*wv\)/.test(ua));
  return { phone, installed, inApp: !installed && (APPS.test(ua) || bare) };
}

const NOWHERE: Place = { phone: null, inApp: false, installed: false };

/** The phone app itself is none of these. */
export function currentPlace(): Place {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return NOWHERE;
  const installed =
    (navigator as { standalone?: boolean }).standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
  return readPlace(navigator.userAgent, installed);
}
