import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import * as api from '@/services/api';
import { authService } from '@/services/auth';
import { announceCompleted } from '@/services/completedNotifier';
import { PREFS_KEY } from '@/store/auth';

/**
 * Looks for claimed envelopes while the app is closed, so "Payment successful"
 * still reaches the phone. The system decides when this runs: at most every
 * 15 minutes on Android, less often on iOS. Instant alerts need the backend to
 * send push notifications; this is the fallback that works without that.
 */
export const BACKGROUND_CHECK_TASK = 'envelope-background-check';

const INTERVAL_MINUTES = 15;
const supported = Platform.OS === 'android' || Platform.OS === 'ios';

// Must run when this file is loaded (it is imported by the app's entry), so the
// task exists even when the system wakes the app without opening it.
if (supported) {
  TaskManager.defineTask(BACKGROUND_CHECK_TASK, async () => {
    try {
      // The app's own polling covers the time it is open.
      if (AppState.currentState === 'active') {
        return BackgroundTask.BackgroundTaskResult.Success;
      }
      const [session, prefsRaw] = await Promise.all([
        authService.restoreSession(),
        AsyncStorage.getItem(PREFS_KEY),
      ]);
      if (!session) return BackgroundTask.BackgroundTaskResult.Success;
      let notificationsOn = true;
      try {
        notificationsOn = prefsRaw
          ? (JSON.parse(prefsRaw) as { pushNotifications?: boolean }).pushNotifications !== false
          : true;
      } catch {
        notificationsOn = true;
      }
      if (!notificationsOn) return BackgroundTask.BackgroundTaskResult.Success;

      const envelopes = await api.getEnvelopes(session.tokens.accessToken);
      await announceCompleted(session.profile.id, envelopes, true);
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Schedules the background check. Safe to call on every sign-in. */
export async function startBackgroundCheck(): Promise<void> {
  if (!supported) return;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_CHECK_TASK)) return;
    await BackgroundTask.registerTaskAsync(BACKGROUND_CHECK_TASK, {
      minimumInterval: INTERVAL_MINUTES,
    });
  } catch {
    // Background work is restricted on this device; in-app checks still run.
  }
}

/** Stops the background check, on sign-out. */
export async function stopBackgroundCheck(): Promise<void> {
  if (!supported) return;
  try {
    if (await TaskManager.isTaskRegisteredAsync(BACKGROUND_CHECK_TASK)) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_CHECK_TASK);
    }
  } catch {
    // Nothing registered.
  }
}
