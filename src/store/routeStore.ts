import { create } from 'zustand';
import { storage } from '../services/storage';

export interface SavedRoute {
  name: string;
  points: { lat: number; lon: number }[];
}

const KEY = 'routes';

function load(): SavedRoute[] {
  try {
    return JSON.parse(storage.getString(KEY) ?? '[]');
  } catch {
    return []; // corrupted value: start empty rather than crash at launch
  }
}

interface RouteState {
  routes: SavedRoute[];
  add: (points: SavedRoute['points'], name?: string) => void;
  remove: (name: string) => void;
}

export const useRouteStore = create<RouteState>((set, get) => {
  const save = (routes: SavedRoute[]) => {
    storage.set(KEY, JSON.stringify(routes));
    set({ routes });
  };
  return {
    routes: load(),
    add: (points, name) => {
      if (points.length < 1) return;
      const names = new Set(get().routes.map((r) => r.name));
      let n = names.size + 1;
      while (names.has(`Route ${n}`)) n++;
      const final = name?.trim() || `Route ${n}`;
      // same name replaces the old path, like saved locations
      save([...get().routes.filter((r) => r.name !== final), { name: final, points }]);
    },
    remove: (name) => save(get().routes.filter((r) => r.name !== name)),
  };
});
