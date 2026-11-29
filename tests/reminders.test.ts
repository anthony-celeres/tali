import { beforeEach, describe, expect, it, vi } from 'vitest';

import { formatReminderTime, listReminders, parseReminder, ReminderPermissionError, removeReminder, saveReminder } from '@/src/services/reminders';

const api = vi.hoisted(() => ({
  setNotificationChannelAsync: vi.fn(), getPermissionsAsync: vi.fn(), requestPermissionsAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(), cancelScheduledNotificationAsync: vi.fn(), getAllScheduledNotificationsAsync: vi.fn(),
  AndroidImportance: { DEFAULT: 3 }, IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
}));

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-notifications', () => api);

beforeEach(() => {
  vi.resetAllMocks();
  api.getPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true });
  api.scheduleNotificationAsync.mockResolvedValue('new-reminder');
});

describe('daily reminders', () => {
  it('accepts valid device-local hours and rejects impossible times', () => {
    expect(parseReminder(' Lunch ', '12', '0')).toEqual({ label: 'Lunch', hour: 12, minute: 0 });
    expect(parseReminder('Dinner', '24', '00')).toBeNull();
    expect(parseReminder('Dinner', '19', '60')).toBeNull();
    expect(parseReminder(' ', '19', '00')).toBeNull();
    expect(formatReminderTime({ label: 'Breakfast', hour: 7, minute: 5 })).toBe('07:05');
  });

  it('schedules a daily notification and cancels the old request when edited', async () => {
    const result = await saveReminder({ label: 'Dinner', hour: 19, minute: 15 }, 'old-reminder');
    expect(result.id).toBe('new-reminder');
    expect(api.scheduleNotificationAsync).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.objectContaining({ title: 'Dinner' }),
      trigger: { type: 'daily', hour: 19, minute: 15, channelId: 'tali-daily-reminders' },
    }));
    expect(api.cancelScheduledNotificationAsync).toHaveBeenCalledWith('old-reminder');
    await removeReminder(result.id);
    expect(api.cancelScheduledNotificationAsync).toHaveBeenLastCalledWith('new-reminder');
  });

  it('rolls back the replacement if cancelling the original reminder fails', async () => {
    api.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('Cancel failed'));
    await expect(saveReminder({ label: 'Dinner', hour: 19, minute: 0 }, 'old-reminder')).rejects.toThrow('Cancel failed');
    expect(api.cancelScheduledNotificationAsync.mock.calls).toEqual([['old-reminder'], ['new-reminder']]);
  });

  it('leaves the schedule untouched when notification permission is denied', async () => {
    api.getPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true });
    api.requestPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false });
    await expect(saveReminder({ label: 'Lunch', hour: 12, minute: 0 })).rejects.toBeInstanceOf(ReminderPermissionError);
    expect(api.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('lists only Tali reminders in time order', async () => {
    const notification = (identifier: string, hour: number, kind = 'tali.dailyReminder') => ({ identifier, content: { title: identifier, data: { kind, hour, minute: 0 } } });
    api.getAllScheduledNotificationsAsync.mockResolvedValue([notification('Dinner', 19), notification('Other', 8, 'other'), notification('Lunch', 12)]);
    expect((await listReminders()).map(({ label }) => label)).toEqual(['Lunch', 'Dinner']);
  });
});
