import { monotonePath } from './monotone-path';

function controlYs(path: string): number[] {
  return [...path.matchAll(/C ([\d.-]+) ([\d.-]+), ([\d.-]+) ([\d.-]+),/g)].flatMap((m) => [
    Number(m[2]),
    Number(m[4]),
  ]);
}

describe('monotonePath', () => {
  it('returns an empty path for no points and a move for one point', () => {
    expect(monotonePath([])).toBe('');
    expect(monotonePath([{ x: 1, y: 2 }])).toBe('M 1 2');
  });

  it('never overshoots below the baseline when values drop to zero', () => {
    const baseline = 200;
    const points = [
      { x: 0, y: 50 },
      { x: 10, y: baseline },
      { x: 20, y: baseline },
      { x: 30, y: 40 },
    ];

    for (const y of controlYs(monotonePath(points))) {
      expect(y).toBeLessThanOrEqual(baseline);
    }
  });

  it('passes through every point', () => {
    const points = [
      { x: 0, y: 10 },
      { x: 5, y: 30 },
      { x: 9, y: 20 },
    ];
    const path = monotonePath(points);

    for (const p of points.slice(1)) {
      expect(path).toContain(`${p.x} ${p.y}`);
    }
  });
});
