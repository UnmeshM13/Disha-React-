import { create } from 'zustand';
import { storage } from '../services/storage';

export interface SavedLocation {
  name: string;
  lat: number;
  lon: number;
  notes: string;
}

const KEY = 'locations';

function load(): SavedLocation[] {
  try {
    return JSON.parse(storage.getString(KEY) ?? '[]');
  } catch {
    return []; // corrupted value: start empty rather than crash at launch
  }
}

interface LocationState {
  locations: SavedLocation[];
  add: (loc: SavedLocation) => void;
  remove: (name: string) => void;
}

export const useLocationStore = create<LocationState>((set, get) => {
  const save = (locations: SavedLocation[]) => {
    storage.set(KEY, JSON.stringify(locations));
    set({ locations });
  };
  return {
    locations: load(),
    // same name replaces the old entry, like the Python version's name-keyed list
    add: (loc) => save([...get().locations.filter((l) => l.name !== loc.name), loc]),
    remove: (name) => save(get().locations.filter((l) => l.name !== name)),
  };
});
