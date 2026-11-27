import { create } from 'zustand';

export interface BoundaryAlert {
  boundaryName: string;
  type: 'restricted' | 'caution';
  event: 'ENTER' | 'EXIT';
}

interface AlertState {
  alert: BoundaryAlert | null;
  show: (alert: BoundaryAlert) => void;
  clear: () => void;
}

// shortcut: one alert at a time (a newer one replaces the open one), upgrade to a queue if zones overlap in practice
export const useAlertStore = create<AlertState>((set) => ({
  alert: null,
  show: (alert) => set({ alert }),
  clear: () => set({ alert: null }),
}));
