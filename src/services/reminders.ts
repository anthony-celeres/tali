import { Platform } from 'react-native';
import type { NotificationPermissionsStatus } from 'expo-notifications';

const channelId = 'tali-daily-reminders';
const reminderType = 'tali.dailyReminder';

export interface ReminderInput {
  label: string;
  hour: number;
  minute: number;
}

export interface Reminder extends ReminderInput {
  id: string;
}

export const supportsReminders = Platform.OS === 'android' || Platform.OS === 'ios';

function notifications() {
  if (!supportsReminders) throw new Error('Device reminders require Android or iOS.');
  return import('expo-notifications');
}

export function parseReminder(label: string, hour: string, minute: string): ReminderInput | null {
  const name = label.trim();
  if (!name || !/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute)) return null;
  const hours = Number(hour);
  const minutes = Number(minute);
  return hours < 24 && minutes < 60 ? { label: name, hour: hours, minute: minutes } : null;
}

export function formatReminderTime({ hour, minute }: ReminderInput): string {
  return [hour, minute].map((part) => String(part).padStart(2, '0')).join(':');
}

export async function configureReminderPresentation() {
  if (!supportsReminders) return;
  const api = await notifications();
  api.setNotificationHandler({
    handleNotification: async (notification) => {
      const isReminder = notification.request.content.data?.kind === reminderType;
      return { shouldShowBanner: isReminder, shouldShowList: isReminder, shouldPlaySound: isReminder, shouldSetBadge: false };
    },
  });
}

export async function listReminders(): Promise<Reminder[]> {
  const api = await notifications();
  const scheduled = await api.getAllScheduledNotificationsAsync();
  const reminders = scheduled.flatMap(({ identifier, content }) => {
    const data = content.data;
    if (data?.kind !== reminderType || typeof content.title !== 'string') return [];
    const input = parseReminder(content.title, String(data.hour), String(data.minute));
    return input ? [{ id: identifier, ...input }] : [];
  });
  return reminders.sort((a, b) => a.hour - b.hour || a.minute - b.minute || a.label.localeCompare(b.label));
}

export class ReminderPermissionError extends Error {}

export async function saveReminder(input: ReminderInput, existingId?: string): Promise<Reminder> {
  const api = await notifications();
  if (Platform.OS === 'android') {
    await api.setNotificationChannelAsync(channelId, { name: 'Tali daily reminders', importance: api.AndroidImportance.DEFAULT });
  }
  const isAllowed = (permission: NotificationPermissionsStatus) => permission.granted ||
    permission.ios?.status === api.IosAuthorizationStatus.PROVISIONAL;
  let permission = await api.getPermissionsAsync();
  if (!isAllowed(permission) && permission.canAskAgain) {
    permission = await api.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
  }
  if (!isAllowed(permission)) throw new ReminderPermissionError('Allow notifications in your device settings to save reminders.');

  const id = await api.scheduleNotificationAsync({
    content: { title: input.label, body: 'Open Tali to log any spending.', sound: 'default', data: { kind: reminderType, hour: input.hour, minute: input.minute } },
    trigger: { type: api.SchedulableTriggerInputTypes.DAILY, hour: input.hour, minute: input.minute, channelId },
  });
  const reminder = { id, ...input };
  if (!existingId) return reminder;
  try {
    await api.cancelScheduledNotificationAsync(existingId);
  } catch (error) {
    await api.cancelScheduledNotificationAsync(id);
    throw error;
  }
  return reminder;
}

export async function removeReminder(id: string): Promise<void> {
  const api = await notifications();
  await api.cancelScheduledNotificationAsync(id);
}
