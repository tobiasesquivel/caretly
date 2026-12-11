import { OpeningDay } from '../../../core/clinic/opening-day';
import { I18n } from '../../../core/i18n/i18n';

export function visitHours(days: OpeningDay[], timeZone: string, now: Date, i18n: I18n) {
  const weekday = new Intl.DateTimeFormat(i18n.locale(), { weekday: 'long', timeZone: 'UTC' });
  const hour12 = i18n.language() === 'en';
  const time = new Intl.DateTimeFormat(i18n.locale(), {
    hour: hour12 ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: hour12 ? 'h12' : 'h23',
    timeZone: 'UTC',
  });
  const format = (value: string) => time.format(new Date('2024-01-01T' + value + 'Z'));
  const dayName = (day: number) => weekday.format(new Date(Date.UTC(2024, 0, 7 + day)));
  const week = [1, 2, 3, 4, 5, 6, 0].map((day) => days.find((row) => row.day === day)!);
  const rows = [];
  for (let i = 0; i < week.length; i++) {
    const first = week[i];
    while (i + 1 < week.length && sameHours(first, week[i + 1])) i++;
    const last = week[i];
    const name = dayName(first.day);
    const from = name.charAt(0).toUpperCase() + name.slice(1);
    rows.push({
      day: first.day,
      name: first === last ? from : i18n.t('welcome.dayRange', { from, to: dayName(last.day) }),
      range: first.isOpen ? format(first.opens) + ' – ' + format(first.closes) : null,
    });
  }

  const parts = new Intl.DateTimeFormat(i18n.locale(), {
    timeZone,
    weekday: 'long',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const localDay = part('weekday');
  const index = week.findIndex((day) => dayName(day.day) === localDay);
  const today = week[index];
  const clock = part('hour') + ':' + part('minute');
  const beforeOpening = clock < today.opens.slice(0, 5);
  const isOpen = today.isOpen && !beforeOpening && clock < today.closes.slice(0, 5);
  let change = '';
  if (isOpen) {
    change = i18n.t('welcome.closesAt', { time: format(today.closes) });
  } else if (today.isOpen && beforeOpening) {
    change = i18n.t('welcome.opensToday', { time: format(today.opens) });
  } else {
    const next = [...week.slice(index + 1), ...week.slice(0, index + 1)].find((day) => day.isOpen);
    if (next) {
      change = i18n.t('welcome.opensOn', { day: dayName(next.day), time: format(next.opens) });
    }
  }
  return { rows, isOpen, change };
}

function sameHours(a: OpeningDay, b: OpeningDay): boolean {
  return a.isOpen === b.isOpen && (!a.isOpen || (a.opens === b.opens && a.closes === b.closes));
}
