import { pointInPolygon, BoundaryChecker, Boundary } from './boundaries';
import boundaries from '../data/boundaries.json';

const square: [number, number][] = [[1, 1], [1, 3], [3, 3], [3, 1]]; // [lat, lon]

describe('pointInPolygon', () => {
  test('inside and outside', () => {
    expect(pointInPolygon(2, 2, square)).toBe(true);
    expect(pointInPolygon(4, 2, square)).toBe(false);
    expect(pointInPolygon(2, 0, square)).toBe(false);
  });
});

describe('BoundaryChecker', () => {
  const zone: Boundary[] = [{ name: 'Z', type: 'restricted', coordinates: square }];

  test('fires enter once, then exit once', () => {
    const events: string[] = [];
    const checker = new BoundaryChecker(zone);
    checker.onEnter = (n) => events.push('enter ' + n);
    checker.onExit = (n) => events.push('exit ' + n);

    checker.check(0, 0); // outside
    checker.check(2, 2); // enter
    checker.check(2.5, 2.5); // still inside: no repeat
    expect(checker.getActiveBoundaries()).toEqual(['Z']);
    checker.check(0, 0); // exit
    expect(events).toEqual(['enter Z', 'exit Z']);
  });

  test('ignores a missing GPS fix', () => {
    const checker = new BoundaryChecker(zone);
    checker.onEnter = () => { throw new Error('should not fire'); };
    expect(() => checker.check(null, null)).not.toThrow();
  });

  test('bundled Mumbai Harbour zone contains its centre', () => {
    const mumbai = (boundaries as Boundary[])[0];
    expect(pointInPolygon(18.93, 72.825, mumbai.coordinates)).toBe(true);
  });
});
