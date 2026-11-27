import { calculateBearing, calculateDistance, calculateEta, bearingToCompass, getNavigationInfo } from './navigation';

// Reference values computed independently in Python (haversine, R = 3440.065 nm).
const mumbai = { lat: 18.9322, lon: 72.8264 };
const kochi = { lat: 9.9312, lon: 76.2673 };
const BEARING = 159.2;
const DISTANCE = 576.18;

describe('Navigation Math', () => {
  test('bearing Mumbai -> Kochi matches reference', () => {
    expect(calculateBearing(mumbai.lat, mumbai.lon, kochi.lat, kochi.lon)).toBeCloseTo(BEARING, 0);
  });

  test('distance Mumbai -> Kochi matches reference (nm)', () => {
    expect(calculateDistance(mumbai.lat, mumbai.lon, kochi.lat, kochi.lon)).toBeCloseTo(DISTANCE, 0);
  });

  test('bearing is always inside 0-360, including due west', () => {
    expect(calculateBearing(0, 10, 0, 0)).toBe(270);
    expect(calculateBearing(0, 0, 10, 0)).toBe(0);
  });

  test('calculateEta formats hours/minutes and handles not moving', () => {
    expect(calculateEta(10, 5)).toBe('2h');
    expect(calculateEta(10, 20)).toBe('30m');
    expect(calculateEta(12.5, 5)).toBe('2h 30m');
    expect(calculateEta(10, 0)).toBe('N/A (not moving)');
  });

  test('bearingToCompass maps degrees to labels', () => {
    expect(bearingToCompass(0)).toBe('N');
    expect(bearingToCompass(90)).toBe('E');
    expect(bearingToCompass(180)).toBe('S');
    expect(bearingToCompass(270)).toBe('W');
    expect(bearingToCompass(45)).toBe('NE');
    expect(bearingToCompass(359)).toBe('N');
  });

  test('getNavigationInfo combines everything', () => {
    const info = getNavigationInfo(mumbai.lat, mumbai.lon, kochi.lat, kochi.lon, 10);
    expect(info.compass).toBe(bearingToCompass(info.bearing));
    expect(info.eta).not.toBe('N/A (not moving)');
  });
});

describe('legAfter', () => {
  const pts = [{ lat: 10, lon: 10 }, { lat: 11, lon: 10 }];
  test('stays on a point until reached, then moves on, and stops at the end', () => {
    const { legAfter } = require('./navigation');
    expect(legAfter(pts, 0, 9, 10)).toBe(0);
    expect(legAfter(pts, 0, 10.0005, 10)).toBe(1);
    expect(legAfter(pts, 2, 11, 10)).toBe(2);
  });
});
