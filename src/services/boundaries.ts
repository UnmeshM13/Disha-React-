/**
 * boundaries.ts
 * ---------------------------------------------------------------
 * This file handles boundary alerts using the Ray Casting algorithm.
 * Boundaries are defined as polygons (a list of [lat, lon] pairs).
 * ---------------------------------------------------------------
 */

export interface Boundary {
  name: string;
  type: 'restricted' | 'caution';
  coordinates: [number, number][]; // [lat, lon]
}

/**
 * Checks if a point (lat, lon) is inside a polygon.
 * Uses the Ray Casting algorithm.
 *
 * @param lat Latitude of the point
 * @param lon Longitude of the point
 * @param polygonCoords List of [lat, lon] pairs forming the polygon
 * @returns True if inside, False if outside
 */
export function pointInPolygon(lat: number, lon: number, polygonCoords: [number, number][]): boolean {
  const n = polygonCoords.length;
  let inside = false;

  const x = lon;
  const y = lat;

  let j = n - 1;
  for (let i = 0; i < n; i++) {
    const xi = polygonCoords[i][1]; // lon
    const yi = polygonCoords[i][0]; // lat
    const xj = polygonCoords[j][1]; // lon
    const yj = polygonCoords[j][0]; // lat

    // Check if the ray crosses this edge
    const crosses = ((yi > y) !== (yj > y)) &&
                    (x < (xj - xi) * (y - yi) / (yj - yi) + xi);

    if (crosses) {
      inside = !inside;
    }
    j = i;
  }

  return inside;
}

/**
 * BoundaryChecker maintains the state of boundary containment.
 * It detects transitions (entering or exiting) to trigger alerts.
 */
export class BoundaryChecker {
  private boundaries: Boundary[] = [];
  private insideStatus: Record<string, boolean> = {};

  // Callbacks for alert events
  public onEnter?: (name: string, type: 'restricted' | 'caution') => void;
  public onExit?: (name: string, type: 'restricted' | 'caution') => void;

  constructor(boundaries: Boundary[]) {
    this.boundaries = boundaries;
    // Initialize status for all boundaries as outside
    this.boundaries.forEach(b => {
      this.insideStatus[b.name] = false;
    });
  }

  /**
   * Call this every time the GPS position updates.
   */
  public check(lat: number | null, lon: number | null): void {
    if (lat === null || lon === null) return;

    for (const boundary of this.boundaries) {
      const { name, type, coordinates } = boundary;

      const currentlyInside = pointInPolygon(lat, lon, coordinates);
      const wasInside = this.insideStatus[name] || false;

      // --- ENTERED a boundary ---
      if (currentlyInside && !wasInside) {
        this.insideStatus[name] = true;
        if (this.onEnter) {
          this.onEnter(name, type);
        }
      }
      // --- EXITED a boundary ---
      else if (!currentlyInside && wasInside) {
        this.insideStatus[name] = false;
        if (this.onExit) {
          this.onExit(name, type);
        }
      }
    }
  }

  /**
   * Returns a list of boundary names the vessel is currently inside.
   */
  public getActiveBoundaries(): string[] {
    return Object.entries(this.insideStatus)
      .filter(([_, inside]) => inside)
      .map(([name]) => name);
  }

  /**
   * Returns all boundary definitions.
   */
  public getAllBoundaries(): Boundary[] {
    return this.boundaries;
  }
}
