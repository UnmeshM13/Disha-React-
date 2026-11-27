import { File, Paths } from 'expo-file-system';

// Tiny synchronous key-value store in one JSON file. Replaces MMKV, whose native
// Nitro module does not exist in Expo Go (it crashed at launch).
// shortcut: rewrites the whole file on every set, fine for a few KB; switch to expo-sqlite if data grows.
const file = new File(Paths.document, 'storage.json');

let data: Record<string, string> = {};
try {
  if (file.exists) data = JSON.parse(file.textSync());
} catch {
  data = {}; // unreadable/corrupt file: start empty rather than crash at launch
}

export const storage = {
  getString: (key: string): string | undefined => data[key],
  set: (key: string, value: string): void => {
    data[key] = value;
    try {
      if (!file.exists) file.create();
      file.writeSync(JSON.stringify(data));
    } catch (e) {
      console.warn('Could not persist storage:', e);
    }
  },
};
