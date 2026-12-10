export interface DayGroup<T> {
  key: string;
  label: string;
  items: T[];
}

export function groupByDay<T extends { startsAt: string }>(
  items: T[],
  timeZone: string,
  locale: string,
  labels: { today: string; tomorrow: string },
): DayGroup<T>[] {
  const keyFormat = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const labelFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const today = keyFormat.format(new Date());
  const tomorrow = keyFormat.format(new Date(Date.now() + 86_400_000));
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const date = new Date(item.startsAt);
    const key = keyFormat.format(date);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const text =
        key === today
          ? labels.today
          : key === tomorrow
            ? labels.tomorrow
            : labelFormat.format(date);
      group = { key, label: text.charAt(0).toLocaleUpperCase() + text.slice(1), items: [] };
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}
