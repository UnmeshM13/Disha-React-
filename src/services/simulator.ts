/**
 * simulator.ts — fake GPS for testing without sailing.
 * While `enabled`, gps.ts stops the phone's real location and this file feeds the app
 * a boat that sails at `speed` knots straight toward `target` (the dotted-line destination on the map),
 * steering itself: `heading` is computed, never set by hand. No target = the boat stays put. All settings live in useSimStore so the UI can change them.
 */
import { create } from 'zustand';
import { GPSPosition } from '../store/gpsStore';
import { EARTH_RADIUS_NM, calculateBearing, calculateDistance } from '../lib/navigation';

const TICK_S = 1;

interface SimState {
  enabled: boolean;
  speed: number; // knots
  heading: number; // degrees 0-359, computed from the target
  target: { lat: number; lon: number } | null;
  lat: number; // live position (editing it = teleporting the boat)
  lon: number;
  setEnabled: (on: boolean) => void;
  setSpeed: (kn: number) => void;
  setTarget: (t: { lat: number; lon: number } | null) => void;
  setPosition: (lat: number, lon: number) => boolean; // false = rejected as invalid
}

// Defaults: just south of the "Restricted Zone - Mumbai Harbour" polygon, heading north into it.
export const DEMO = { lat: 18.895, lon: 72.825, heading: 0, speed: 10 };

export const useSimStore = create<SimState>((set) => ({
  enabled: false,
  speed: DEMO.speed,
  heading: DEMO.heading,
  target: null,
  lat: DEMO.lat,
  lon: DEMO.lon,
  setEnabled: (enabled) => set({ enabled }),
  setSpeed: (kn) => set((s) => ({ speed: Number.isFinite(kn) ? Math.max(0, kn) : s.speed })),
  setTarget: (target) => set({ target }),
  setPosition: (lat, lon) => {
    // trust boundary: values come from text inputs
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return false;
    set({ lat, lon });
    return true;
  },
}));

/** Great-circle destination: where you end up after `seconds` at `speedKnots` on `headingDeg`. */
export function stepPosition(lat: number, lon: number, headingDeg: number, speedKnots: number, seconds: number) {
  const d = (speedKnots * seconds) / 3600 / EARTH_RADIUS_NM; // angular distance in radians
  const brg = (headingDeg * Math.PI) / 180;
  const p1 = (lat * Math.PI) / 180;
  const l1 = (lon * Math.PI) / 180;

  const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(brg));
  const l2 = l1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));

  return { lat: (p2 * 180) / Math.PI, lon: ((((l2 * 180) / Math.PI) + 540) % 360) - 180 };
}

let ticking = false; // lets the subscriber tell our own position updates from UI edits

/**
 * Starts the fake boat. Emits once a second while enabled, and immediately when the UI changes anything.
 * Returns a stop function.
 */
export function startSimulator(onUpdate: (p: GPSPosition) => void): () => void {
  const emit = (advance: boolean) => {
    const s = useSimStore.getState();
    if (!s.enabled) return;
    const t = s.target;
    const dist = t ? calculateDistance(s.lat, s.lon, t.lat, t.lon) : 0;
    const moving = !!t && dist > 0 && s.speed > 0;
    if (advance && moving) {
      const heading = calculateBearing(s.lat, s.lon, t!.lat, t!.lon);
      const stepNm = (s.speed * TICK_S) / 3600;
      ticking = true;
      // never overshoot: if this tick would pass the target, land on it
      useSimStore.setState(
        dist <= stepNm ? { lat: t!.lat, lon: t!.lon, heading } : { ...stepPosition(s.lat, s.lon, heading, s.speed, TICK_S), heading }
      );
      ticking = false;
    }
    const { lat, lon, heading } = useSimStore.getState();
    onUpdate({ lat, lon, speed: moving ? s.speed : 0, heading, active: true, error: null });
  };

  const timer = setInterval(() => emit(true), TICK_S * 1000);
  const unsubscribe = useSimStore.subscribe(() => {
    if (!ticking) emit(false); // toggle/speed/heading/position edited: show it now, not at the next tick
  });

  return () => {
    clearInterval(timer);
    unsubscribe();
  };
}
