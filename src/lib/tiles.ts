/**
 * tiles.ts — pure slippy-map tile math (no native imports, so it is unit-testable).
 */

export interface Tile { z: number; x: number; y: number }

const MAX_LAT = 85.0511; // Web Mercator limit

export function lonToX(lon: number, z: number): number {
  return Math.floor(((lon + 180) / 360) * 2 ** z);
}

export function latToY(lat: number, z: number): number {
  const r = (Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
}

/** Every tile covering a square of ±radiusDeg around a point, for zoom levels minZ..maxZ. */
export function tilesForArea(lat: number, lon: number, radiusDeg: number, minZ: number, maxZ: number): Tile[] {
  const tiles: Tile[] = [];
  for (let z = minZ; z <= maxZ; z++) {
    const last = 2 ** z - 1;
    const x0 = Math.max(0, lonToX(lon - radiusDeg, z));
    const x1 = Math.min(last, lonToX(lon + radiusDeg, z));
    const y0 = Math.max(0, latToY(lat + radiusDeg, z)); // north edge = smaller y
    const y1 = Math.min(last, latToY(lat - radiusDeg, z));
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) tiles.push({ z, x, y });
    }
  }
  return tiles;
}
