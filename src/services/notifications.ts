import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer } from 'expo-audio';
import { useAlertStore } from '../store/alertStore';

let soundPlayer: ReturnType<typeof createAudioPlayer> | null = null;

// Without a handler, notifications are silently dropped while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function setupNotifications() {
  if (Platform.OS !== 'web') {
    try {
      soundPlayer = createAudioPlayer(require('../../assets/alert.wav'));
    } catch (e) {
      console.warn('Failed to open sound file:', e);
    }
  } else {
    console.log('Web platform - audio not available');
  }

  // Android 13+ and iOS need an explicit grant; the in-app modal still works if denied.
  try {
    await Notifications.requestPermissionsAsync();
  } catch (e) {
    console.warn('Notification permission request failed:', e);
  }
}




function playSound(loop: boolean) {
  if (Platform.OS === 'web' || !soundPlayer) return;
  try {
    soundPlayer.loop = loop;
    soundPlayer.seekTo(0);
    soundPlayer.play();
  } catch (e) {
    console.warn('Failed to play audio:', e);
  }
}

export function stopSound() {
  if (Platform.OS === 'web' || !soundPlayer) return;
  try {
    soundPlayer.pause();
  } catch (e) {
    console.warn('Failed to stop audio:', e);
  }
}

export async function triggerBoundaryAlert(
  name: string,
  type: 'restricted' | 'caution',
  event: 'ENTER' | 'EXIT'
) {
  // In-app popup first - this always works
  useAlertStore.getState().show({ boundaryName: name, type, event });

  // Haptic feedback for all events (works on mobile platforms)
  if (Platform.OS !== 'web') {
    try {
      await Haptics.notificationAsync(
        type === 'restricted' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Warning
      );
    } catch (e) {
      console.warn('Failed to play haptic feedback:', e);
    }
  }

  // Notification for display - works on both Android and iOS with Expo Go
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: event === 'ENTER' ? 'Boundary Alert' : 'Boundary Exit',
        body: `${event === 'ENTER' ? 'Entered' : 'Exited'} ${type} zone: ${name}`,
        data: { boundaryName: name, type, event },
      },
      trigger: null, // send immediately
    });
  } catch (e) {
    console.warn('Failed to schedule local notification:', e);
  }

  // Restricted: siren loops until the zone is left or the alert is acknowledged. Caution: one beep.
  if (event === 'EXIT') stopSound();
  else playSound(type === 'restricted');
}
