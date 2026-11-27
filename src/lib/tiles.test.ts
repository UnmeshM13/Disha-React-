import { lonToX, latToY, tilesForArea } from './tiles';

describe('Tile math', () => {
  test('known tiles (checked against the OSM slippy-map formula)', () => {
    expect([lonToX(0, 1), latToY(0, 1)]).toEqual([1, 1]);
    expect([lonToX(72.8264, 10), latToY(18.9322, 10)]).toEqual([719, 457]);
  });

  test('area covers the centre tile and has the expected size at zoom 0', () => {
    const tiles = tilesForArea(18.9322, 72.8264, 1, 10, 10);
    expect(tiles).toContainEqual({ z: 10, x: 719, y: 457 });
    expect(tilesForArea(10, 10, 1, 0, 0)).toEqual([{ z: 0, x: 0, y: 0 }]);
  });

  test('never returns tiles outside the world, even at the poles/antimeridian', () => {
    for (const t of tilesForArea(89, 179.9, 5, 3, 3)) {
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x).toBeLessThan(8);
      expect(t.y).toBeGreaterThanOrEqual(0);
      expect(t.y).toBeLessThan(8);
    }
  });
});
