import { groupByDay } from './day-groups';

describe('groupByDay', () => {
  const labels = { today: 'Hoy', tomorrow: 'Mañana' };

  it('groups consecutive items by local day in the clinic time zone', () => {
    const items = [
      { id: 'a', startsAt: '2026-03-02T12:00:00Z' },
      { id: 'b', startsAt: '2026-03-02T20:00:00Z' },
      { id: 'c', startsAt: '2026-03-03T02:30:00Z' },
      { id: 'd', startsAt: '2026-03-03T13:00:00Z' },
    ];

    const groups = groupByDay(items, 'America/Argentina/Buenos_Aires', 'es-AR', labels);

    expect(groups.map((g) => g.key)).toEqual(['2026-03-02', '2026-03-03']);
    expect(groups[0].items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(groups[1].items.map((i) => i.id)).toEqual(['d']);
  });

  it('labels today and tomorrow and capitalizes other days', () => {
    const now = new Date();
    const later = new Date(now.getTime() + 5 * 86_400_000);
    const groups = groupByDay(
      [
        { startsAt: now.toISOString() },
        { startsAt: new Date(now.getTime() + 86_400_000).toISOString() },
        { startsAt: later.toISOString() },
      ],
      'UTC',
      'es-AR',
      labels,
    );

    expect(groups[0].label).toBe('Hoy');
    expect(groups[1].label).toBe('Mañana');
    expect(groups[2].label.charAt(0)).toBe(groups[2].label.charAt(0).toUpperCase());
  });
});
