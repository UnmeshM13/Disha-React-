import * as Location from 'expo-location';
import { GPSPosition } from '../store/gpsStore';
import { startSimulator, useSimStore } from './simulator';

const NO_FIX: GPSPosition = { lat: null, lon: null, speed: 0, heading: 0, active: false, error: null };

/** The phone's real GPS via expo-location. Returns the subscription, or null if unavailable. */
async function watchReal(onUpdate: (p: GPSPosition) => void) {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      onUpdate({ ...NO_FIX, error: 'Permission to access location was denied' });
      return null;
    }

    // watchPositionAsync is event-driven and better for battery than polling
    return await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 2000,
        distanceInterval: 5,
      },
      (loc) => {
        onUpdate({
          lat: loc.coords.latitude,
          lon: loc.coords.longitude,
          // expo-location reports -1 for "unknown" speed/heading; clamp so the UI never shows negatives
          speed: Math.max(loc.coords.speed ?? 0, 0) * 1.944, // m/s to knots
          heading: Math.max(loc.coords.heading ?? 0, 0),
          active: true,
          error: null,
        });
      }
    );
  } catch (error: any) {
    onUpdate({ ...NO_FIX, error: error.message || 'An unexpected GPS error occurred' });
    return null;
  }
}

/**
 * GPS update stream: real phone location normally, the simulator while it is switched on
 * (the real watcher is stopped then, so no real position leaks in). Returns { remove }.
 */
export async function startGPS(onUpdate: (p: GPSPosition) => void) {
  let real: { remove: () => void } | null = null;

  const apply = async () => {
    if (useSimStore.getState().enabled) {
      real?.remove();
      real = null;
      return;
    }
    if (real) return;
    const sub = await watchReal(onUpdate);
    // simulator may have been switched on, or another apply may have won, while we awaited
    if (useSimStore.getState().enabled || real) sub?.remove();
    else real = sub;
  };

  const stopSim = startSimulator(onUpdate);
  const unsubscribe = useSimStore.subscribe((s, prev) => {
    if (s.enabled === prev.enabled) return;
    // Back to real GPS: drop the fake position until a real fix arrives, never show it as real.
    if (!s.enabled) onUpdate(NO_FIX);
    apply();
  });

  await apply();

  return {
    remove: () => {
      unsubscribe();
      stopSim();
      real?.remove();
      real = null;
    },
  };
}
