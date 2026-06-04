import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '../api/supabaseClient';

// How notifications behave when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Set up Android notification channel
export async function setupAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('task-reminders', {
      name: 'Task Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4F46E5',
      sound: 'default',
    });
  }
}

// Request permissions and return status
export async function requestPermissions() {
  if (!Device.isDevice) {
    return { granted: false, message: 'Must use physical device for notifications' };
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return {
    granted: finalStatus === 'granted',
    message: finalStatus === 'granted'
      ? 'Notifications enabled'
      : 'Permission denied — enable notifications in device settings',
  };
}

// Get Expo push token and save it to Supabase
export async function registerPushToken() {
  const { granted } = await requestPermissions();
  if (!granted) return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId
    ?? Constants.easConfig?.projectId;

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  const token = tokenData.data;

  // Store in Supabase (upsert to avoid duplicates)
  await supabase
    .from('push_tokens')
    .upsert({ token, device_id: Device.modelName }, { onConflict: 'token' });

  return token;
}

// Schedule a local notification for a task
export async function scheduleTaskNotification(task) {
  const triggerDate = new Date(task.due_date);
  // Notify 10 minutes before due
  triggerDate.setMinutes(triggerDate.getMinutes() - 10);

  if (triggerDate <= new Date()) return null; // Already past

  const notifId = await Notifications.scheduleNotificationAsync({
    content: {
      title: '⏰ Task Due Soon',
      body: `"${task.title}" is due in 10 minutes!`,
      sound: 'default',
      data: { taskId: task.id, screen: 'TaskDetail' }, // used for tap navigation
    },
    trigger: {
      channelId: 'task-reminders',
      date: triggerDate,
    },
  });

  return notifId;
}

// Cancel a scheduled notification
export async function cancelTaskNotification(notifId) {
  if (notifId) {
    await Notifications.cancelScheduledNotificationAsync(notifId);
  }
}

// Get all pending scheduled notifications (for debugging/display)
export async function getAllScheduledNotifications() {
  return await Notifications.getAllScheduledNotificationsAsync();
}