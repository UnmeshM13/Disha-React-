/**
 * navigation.ts
 * ---------------------------------------------------------------
 * This file handles all navigation math:
 *   - Bearing (what direction to go, in degrees 0-360)
 *   - Distance (how far away in nautical miles)
 *   - ETA (how long until we arrive, based on current speed)
 * ---------------------------------------------------------------
 */

// Earth's radius in nautical miles (1 nautical mile = 1852 metres)
export const EARTH_RADIUS_NM = 3440.065;

/**
 * Calculates the compass bearing from point A to point B.
 * Returns a value between 0 and 360 degrees.
 *
 * 0°   = North
 * 90°  = East
 * 180° = South
 * 270° = West
 *
 * @param lat1 Current latitude (decimal degrees)
 * @param lon1 Current longitude (decimal degrees)
 * @param lat2 Destination latitude (decimal degrees)
 * @param lon2 Destination longitude (decimal degrees)
 * @returns bearing in degrees (0-360) rounded to 1 decimal
 */
export function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const lat1_r = (lat1 * Math.PI) / 180;
  const lat2_r = (lat2 * Math.PI) / 180;
  const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

  const x = Math.sin(deltaLon) * Math.cos(lat2_r);
  const y = Math.cos(lat1_r) * Math.sin(lat2_r) -
            Math.sin(lat1_r) * Math.cos(lat2_r) * Math.cos(deltaLon);

  const bearingRad = Math.atan2(x, y);
  let bearingDeg = (bearingRad * 180) / Math.PI;

  // Normalize to 0-360 range
  bearingDeg = (bearingDeg + 360) % 360;

  return Math.round(bearingDeg * 10) / 10;
}

/**
 * Calculates the great-circle distance between two points.
 * Uses the Haversine formula — accurate for ocean navigation.
 *
 * @param lat1 Current latitude (decimal degrees)
 * @param lon1 Current longitude (decimal degrees)
 * @param lat2 Destination latitude (decimal degrees)
 * @param lon2 Destination longitude (decimal degrees)
 * @returns distance in nautical miles rounded to 2 decimals
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const lat1_r = (lat1 * Math.PI) / 180;
  const lat2_r = (lat2 * Math.PI) / 180;
  const deltaLat = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

  const a = Math.sin(deltaLat / 2) ** 2 +
            Math.cos(lat1_r) * Math.cos(lat2_r) * Math.sin(deltaLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distanceNm = EARTH_RADIUS_NM * c;
  return Math.round(distanceNm * 100) / 100;
}

/**
 * Calculates estimated time of arrival based on distance and speed.
 *
 * @param distanceNm distance to destination in nautical miles
 * @param speedKnots current speed in knots (nautical miles per hour)
 * @returns human-readable ETA string like "2h 35m" or "45m"
 */
export function calculateEta(distanceNm: number, speedKnots: number): string {
  if (speedKnots === null || !isFinite(speedKnots) || speedKnots < 0.1) {
    return "N/A (not moving)";
  }

  const hoursTotal = distanceNm / speedKnots;
  const hours = Math.floor(hoursTotal);
  const minutes = Math.floor((hoursTotal - hours) * 60);

  if (hours === 0) {
    return `${minutes}m`;
  } else if (minutes === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${minutes}m`;
  }
}

/**
 * Converts a numeric bearing to a compass direction label.
 *
 * @param bearing degrees 0-360
 * @returns compass label (N, NE, E, SE, S, SW, W, NW)
 */
export function bearingToCompass(bearing: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.floor((bearing + 22.5) / 45) % 8;
  return directions[index];
}

export interface NavInfo {
  bearing: number;
  compass: string;
  distance_nm: number;
  eta: string;
}

/**
 * All-in-one function: returns bearing, distance, ETA and compass label.
 */
export function getNavigationInfo(
  currentLat: number,
  currentLon: number,
  destLat: number,
  destLon: number,
  speedKnots: number = 0
): NavInfo {
  const bearing = calculateBearing(currentLat, currentLon, destLat, destLon);
  const distance = calculateDistance(currentLat, currentLon, destLat, destLon);
  const eta = calculateEta(distance, speedKnots);
  const compass = bearingToCompass(bearing);

  return {
    bearing,
    compass,
    distance_nm: distance,
    eta,
  };
}

export const ARRIVE_NM = 0.1; // ~185 m: close enough to count a path point as reached
// shortcut: checked once per GPS update, so a boat faster than ~ARRIVE_NM*2 per update could skip a point; fine at sea speeds.

/** Which point of a path to head for next: moves on once the boat is within ARRIVE_NM of point `leg`. */
export function legAfter(points: { lat: number; lon: number }[], leg: number, lat: number, lon: number): number {
  if (leg >= points.length) return leg;
  return calculateDistance(lat, lon, points[leg].lat, points[leg].lon) < ARRIVE_NM ? leg + 1 : leg;
}
