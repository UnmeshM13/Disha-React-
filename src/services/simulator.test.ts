import { stepPosition, startSimulator, useSimStore, DEMO } from './simulator';
import { EARTH_RADIUS_NM } from '../lib/navigation';
import { GPSPosition } from '../store/gpsStore';

const DEG_PER_NM = 180 / Math.PI / EARTH_RADIUS_NM;

describe('stepPosition', () => {
  test('60 kn north for an hour moves 60 nm of latitude', () => {
    const p = stepPosition(0, 0, 0, 60, 3600);
    expect(p.lat).toBeCloseTo(60 * DEG_PER_NM, 4);
    expect(p.lon).toBeCloseTo(0, 6);
  });

  test('east at 60 degrees latitude covers twice the longitude per nm', () => {
    const p = stepPosition(60, 10, 90, 30, 3600);
    expect(p.lon - 10).toBeCloseTo((30 * DEG_PER_NM) / Math.cos((60 * Math.PI) / 180), 1);
  });

  test('crossing the antimeridian wraps longitude into -180..180', () => {
    const p = stepPosition(0, 179.9, 90, 60, 3600);
    expect(p.lon).toBeLessThan(-179);
    expect(p.lon).toBeGreaterThanOrEqual(-180);
  });
});

describe('useSimStore validation', () => {
  beforeEach(() => useSimStore.setState({ enabled: false, speed: 10, heading: 0 }));

  test('speed is clamped at 0 (no upper limit), NaN is ignored', () => {
    const s = useSimStore.getState();
    s.setSpeed(-5);
    expect(useSimStore.getState().speed).toBe(0);
    s.setSpeed(9999);
    expect(useSimStore.getState().speed).toBe(9999);
    s.setSpeed(NaN);
    expect(useSimStore.getState().speed).toBe(9999);
  });

  test('invalid positions are rejected', () => {
    const s = useSimStore.getState();
    expect(s.setPosition(91, 0)).toBe(false);
    expect(s.setPosition(0, 181)).toBe(false);
    expect(s.setPosition(NaN, 0)).toBe(false);
    expect(s.setPosition(12, 34)).toBe(true);
    expect(useSimStore.getState().lat).toBe(12);
  });
});

describe('startSimulator', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('silent while off; moves once a second while on; reacts to UI edits at once', () => {
    useSimStore.setState({ enabled: false, speed: 60, heading: 0, lat: 0, lon: 0, target: { lat: 10, lon: 0 } });
    const updates: GPSPosition[] = [];
    const stop = startSimulator((p) => updates.push(p));

    jest.advanceTimersByTime(3000);
    expect(updates).toHaveLength(0); // off: nothing emitted

    useSimStore.getState().setEnabled(true);
    expect(updates).toHaveLength(1); // immediate emit, boat has not moved yet
    expect(updates[0].lat).toBe(0);

    jest.advanceTimersByTime(2000);
    expect(updates).toHaveLength(3); // exactly one emit per tick (no double emit)
    expect(updates[2].lat).toBeCloseTo((2 * 60 * DEG_PER_NM) / 3600, 6);
    expect(updates[2].speed).toBe(60);
    expect(updates[2].active).toBe(true);

    useSimStore.getState().setSpeed(0);
    const before = updates[updates.length - 1].lat;
    jest.advanceTimersByTime(2000);
    expect(updates[updates.length - 1].lat).toBe(before); // stopped boat stays put

    stop();
    const n = updates.length;
    jest.advanceTimersByTime(3000);
    expect(updates).toHaveLength(n);
  });
});

describe('simulator steering', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('heading is computed from the target; no target means no movement; never overshoots', () => {
    useSimStore.setState({ enabled: true, speed: 60, heading: 0, lat: 0, lon: 0, target: null });
    const updates: GPSPosition[] = [];
    const stop = startSimulator((p) => updates.push(p));

    jest.advanceTimersByTime(3000);
    expect(updates[updates.length - 1]).toMatchObject({ lat: 0, lon: 0, speed: 0 }); // no target: stays put

    useSimStore.getState().setTarget({ lat: 0, lon: 10 }); // due east
    jest.advanceTimersByTime(1000);
    expect(updates[updates.length - 1].heading).toBe(90);
    expect(updates[updates.length - 1].lon).toBeGreaterThan(0);

    useSimStore.setState({ lat: 0, lon: 0, speed: 1000000 }); // one tick would sail far past the target
    useSimStore.getState().setTarget({ lat: 0, lon: 0.5 });
    jest.advanceTimersByTime(1000);
    expect(updates[updates.length - 1].lon).toBeCloseTo(0.5, 6); // landed on it
    jest.advanceTimersByTime(1000);
    expect(updates[updates.length - 1].speed).toBe(0); // arrived: stopped
    stop();
  });
});

describe('demo preset', () => {
  test('sails into the Mumbai Harbour zone and out again, firing enter then exit', () => {
    const { BoundaryChecker } = require('./boundaries');
    const zones = require('../data/boundaries.json');
    const checker = new BoundaryChecker(zones);
    const events: string[] = [];
    checker.onEnter = (n: string) => events.push('enter ' + n);
    checker.onExit = (n: string) => events.push('exit ' + n);

    let { lat, lon } = DEMO;
    for (let i = 0; i < 3 * 3600; i++) { // up to 3 simulated hours at 10 kn
      ({ lat, lon } = stepPosition(lat, lon, DEMO.heading, DEMO.speed, 1));
      checker.check(lat, lon);
      if (events.length === 2) break;
    }
    expect(events).toEqual(['enter Restricted Zone - Mumbai Harbour', 'exit Restricted Zone - Mumbai Harbour']);
  });
});
