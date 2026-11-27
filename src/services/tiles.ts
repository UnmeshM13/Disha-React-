import { Directory, File, Paths } from 'expo-file-system';
import { Tile } from '../lib/tiles';

const ROOT = new Directory(Paths.document, 'tiles');

// Plain path (no file://) with {z}/{x}/{y} placeholders, as react-native-maps LocalTile expects.
export const LOCAL_TILE_TEMPLATE =
  decodeURI(ROOT.uri).replace(/^file:\/\//, '').replace(/\/$/, '') + '/{z}/{x}/{y}.png';

// OSM's tile policy discourages bulk downloads: keep requests few and slow.
export const MAX_TILES = 1500;
const BATCH = 2;
// Point this at a provider whose terms allow offline downloads (own server, MapTiler, Stadia...).
// OSM's public server discourages bulk use and may refuse (403); the Offline screen reports failures.
const TILE_URL = process.env.EXPO_PUBLIC_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const USER_AGENT = 'Disha/1.0 (offline navigation for fishermen)';

async function fetchTile({ z, x, y }: Tile) {
  const dir = new Directory(ROOT, String(z), String(x));
  const file = new File(dir, `${y}.png`);
  if (file.exists) return; // resume: skip what we already have
  dir.create({ intermediates: true, idempotent: true });
  await File.downloadFileAsync(TILE_URL.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)), file, {
    headers: { 'User-Agent': USER_AGENT },
  });
}

/** Downloads tiles in small batches. Returns how many failed (e.g. signal lost mid-way). */
export async function downloadTiles(
  tiles: Tile[],
  onProgress: (done: number, failed: number) => void
): Promise<number> {
  let done = 0;
  let failed = 0;
  for (let i = 0; i < tiles.length; i += BATCH) {
    await Promise.all(
      tiles.slice(i, i + BATCH).map(async (t) => {
        try {
          await fetchTile(t);
        } catch {
          failed++;
        }
        onProgress(++done, failed);
      })
    );
  }
  return failed;
}
