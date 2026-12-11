import { TestBed } from '@angular/core/testing';
import { I18n } from '../../../core/i18n/i18n';
import { visitHours } from './visit-hours';

describe('clinic visiting hours', () => {
  const zone = 'America/Argentina/Buenos_Aires';
  const days = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    isOpen: day !== 0,
    opens: '08:00',
    closes: day === 6 ? '14:00' : '19:00',
  }));
  let i18n: I18n;

  beforeEach(() => {
    localStorage.clear();
    i18n = TestBed.inject(I18n);
  });

  it('groups only consecutive days and splits a changed day', () => {
    const changed = days.map((d) => (d.day === 3 ? { ...d, opens: '10:00' } : d));
    const { rows } = visitHours(changed, zone, new Date('2026-12-11T16:10:00Z'), i18n);
    expect(rows.map((r) => [r.name, r.range])).toEqual([
      ['Lunes a martes', '08:00 – 19:00'],
      ['Miércoles', '10:00 – 19:00'],
      ['Jueves a viernes', '08:00 – 19:00'],
      ['Sábado', '08:00 – 14:00'],
      ['Domingo', null],
    ]);
  });

  it('uses the clinic clock and changes at the exact opening and closing minutes', () => {
    const status = (time: string) =>
      visitHours(days, zone, new Date('2026-12-11T' + time + ':00Z'), i18n);
    expect(status('10:59')).toMatchObject({ isOpen: false, change: 'Abre hoy a las 08:00' });
    expect(status('11:00')).toMatchObject({ isOpen: true, change: 'Cierra a las 19:00' });
    expect(status('21:59').isOpen).toBe(true);
    expect(status('22:00')).toMatchObject({ isOpen: false, change: 'Abre el sábado a las 08:00' });
  });

  it('finds the next opening after the weekend and formats it in the selected language', () => {
    const now = new Date('2026-12-13T01:00:00Z');
    i18n.use('en');
    expect(visitHours(days, zone, now, i18n).change).toMatch(/^Opens Monday at 8:00\sAM$/);
    i18n.use('pt');
    expect(visitHours(days, zone, now, i18n).change).toBe('Abre segunda-feira às 08:00');
  });

  it('does not promise an opening if all days are closed', () => {
    const closed = days.map((d) => ({ ...d, isOpen: false }));
    const hours = visitHours(closed, zone, new Date('2026-12-11T12:00:00Z'), i18n);
    expect(hours).toMatchObject({
      isOpen: false,
      change: '',
      rows: [{ name: 'Lunes a domingo', range: null }],
    });
  });
});
