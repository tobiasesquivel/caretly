import { Pipe, PipeTransform, inject } from '@angular/core';
import { Clinic } from '../clinic/clinic';
import { I18n } from '../i18n/i18n';

export type DateStyle =
  | 'date'
  | 'dateShort'
  | 'time'
  | 'clock'
  | 'dayPeriod'
  | 'dateTime'
  | 'weekday'
  | 'dayMonth'
  | 'long'
  | 'monthYear';

const formats: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  date: { day: 'numeric', month: 'short', year: 'numeric' },
  dateShort: { day: '2-digit', month: '2-digit', year: 'numeric' },
  time: { hour: '2-digit', minute: '2-digit' },
  clock: { hour: '2-digit', minute: '2-digit' },
  dayPeriod: { hour: '2-digit', minute: '2-digit' },
  dateTime: { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
  weekday: { weekday: 'short' },
  dayMonth: { day: 'numeric', month: 'short' },
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  monthYear: { month: 'long', year: 'numeric' },
};

@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
  readonly #i18n = inject(I18n);
  readonly #clinic = inject(Clinic);
  readonly #cache = new Map<string, Intl.DateTimeFormat>();

  transform(
    value: string | Date | null | undefined,
    style: DateStyle = 'date',
    dateOnly = false,
  ): string {
    if (!value) {
      return '';
    }
    const date =
      typeof value === 'string' ? new Date(dateOnly ? `${value}T12:00:00Z` : value) : value;
    const timeZone = dateOnly ? 'UTC' : this.#clinic.timeZone();
    const key = `${this.#i18n.locale()}|${timeZone}|${style}`;
    let format = this.#cache.get(key);
    if (!format) {
      const hour12 = this.#i18n.language() === 'en';
      format = new Intl.DateTimeFormat(this.#i18n.locale(), {
        ...formats[style],
        timeZone,
        ...(formats[style].hour
          ? { hour: hour12 ? 'numeric' : '2-digit', hourCycle: hour12 ? 'h12' : 'h23' }
          : {}),
      });
      this.#cache.set(key, format);
    }
    if (style === 'clock' || style === 'dayPeriod') {
      const parts = format.formatToParts(date);
      return style === 'dayPeriod'
        ? (parts.find((p) => p.type === 'dayPeriod')?.value ?? '')
        : parts
            .filter((p) => p.type !== 'dayPeriod')
            .map((p) => p.value)
            .join('')
            .trim();
    }
    const text = format.format(date);
    if (style === 'long') {
      const [weekday, ...rest] = text.split(', ');
      const day = rest.join(', ').replaceAll(' ', '\u00a0');
      return weekday.charAt(0).toLocaleUpperCase() + weekday.slice(1) + (day ? `, ${day}` : '');
    }
    return style === 'weekday' || style === 'monthYear'
      ? text.charAt(0).toLocaleUpperCase() + text.slice(1)
      : text;
  }
}
