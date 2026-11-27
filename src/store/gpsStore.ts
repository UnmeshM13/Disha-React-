import { create } from 'zustand';

export interface GPSPosition {
  lat: number | null;
  lon: number | null;
  speed: number;       // knots
  heading: number;
  active: boolean;
  error: string | null;
}

interface GPSState {
  position: GPSPosition;
  setPosition: (pos: GPSPosition) => void;
  clearPosition: () => void;
}

export const useGPSStore = create<GPSState>((set) => ({
  position: {
    lat: null,
    lon: null,
    speed: 0,
    heading: 0,
    active: false,
    error: null,
  },
  setPosition: (position) => set({ position }),
  clearPosition: () => set({
    position: { lat: null, lon: null, speed: 0, heading: 0, active: false, error: null }
  }),
}));
