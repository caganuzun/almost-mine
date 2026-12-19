// Device side of notifications: permission, schedule, cancel. Local only, no push server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import type { PlannedNotification } from './notify';

export type Permission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const PREFIX = 'am-';
const CHANNEL = 'almost-mine';
const DISMISSED_KEY = 'almost-mine/notify-offer-dismissed/v1';

export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

let configured = false;

/** Call once at startup. While the app is open, the in-app celebration and toast do the talking. */
export function configureNotifications() {
  if (!notificationsSupported || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Almost Mine',
      importance: AndroidImportance.HIGH,
    }).catch(() => {});
  }
}

export async function getPermission(): Promise<Permission> {
  if (!notificationsSupported) return 'unsupported';
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
    return p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unsupported';
  }
}

/** Asks the system. If the person said no before, the OS will not ask again, so open Settings instead. */
export async function askPermission(): Promise<Permission> {
  const now = await getPermission();
  if (now === 'granted' || now === 'unsupported') return now;
  if (now === 'denied') {
    Linking.openSettings().catch(() => {});
    return 'denied';
  }
  try {
    const p = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    return p.granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function offerDismissed(): Promise<boolean> {
  return (await AsyncStorage.getItem(DISMISSED_KEY).catch(() => null)) === '1';
}

export async function dismissOffer(): Promise<void> {
  await AsyncStorage.setItem(DISMISSED_KEY, '1').catch(() => {});
}

/** Replace everything we scheduled with the new plan. Other apps' or system entries are untouched. */
export async function applyPlan(plan: PlannedNotification[]): Promise<void> {
  if (!notificationsSupported) return;
  try {
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      existing
        .filter((n) => n.identifier.startsWith(PREFIX))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    if ((await getPermission()) !== 'granted') return;
    await Promise.all(
      plan.map((p) =>
        Notifications.scheduleNotificationAsync({
          identifier: PREFIX + p.id,
          content: { title: p.title, body: p.body, data: { kind: p.kind, itemId: p.itemId ?? null } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: p.at,
            ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
          },
        }),
      ),
    );
  } catch {
    // Notifications are a bonus; the app works the same without them.
  }
}
