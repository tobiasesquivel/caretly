import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { I18n } from '../i18n/i18n';
import { LocalDatePipe } from './local-date-pipe';

describe('LocalDatePipe', () => {
  const afternoon = '2026-12-10T19:00:00Z';
  const morning = '2026-12-10T12:05:00Z';
  let pipe: LocalDatePipe;
  let i18n: I18n;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    i18n = TestBed.inject(I18n);
    pipe = TestBed.runInInjectionContext(() => new LocalDatePipe());
  });

  it('uses the 24-hour clock with two-digit hours in Spanish and Portuguese', () => {
    expect(pipe.transform(afternoon, 'time')).toBe('16:00');
    expect(pipe.transform(morning, 'time')).toBe('09:05');
    expect(pipe.transform(afternoon, 'clock')).toBe('16:00');
    expect(pipe.transform(afternoon, 'dayPeriod')).toBe('');
    i18n.use('pt');
    expect(pipe.transform(morning, 'time')).toBe('09:05');
    expect(pipe.transform(morning, 'dayPeriod')).toBe('');
  });

  it('uses the 12-hour clock without a leading zero in English', () => {
    i18n.use('en');
    expect(pipe.transform(afternoon, 'time')).toMatch(/^4:00\sPM$/);
    expect(pipe.transform(morning, 'time')).toMatch(/^9:05\sAM$/);
  });

  it('splits the English time into the clock and the day period', () => {
    i18n.use('en');
    expect(pipe.transform(afternoon, 'clock')).toBe('4:00');
    expect(pipe.transform(afternoon, 'dayPeriod')).toBe('PM');
    expect(pipe.transform(morning, 'clock')).toBe('9:05');
    expect(pipe.transform(morning, 'dayPeriod')).toBe('AM');
  });

  it('keeps the day and month of the long date on one line', () => {
    expect(pipe.transform(afternoon, 'long')).toBe('Jueves, 10\u00a0de\u00a0diciembre');
    i18n.use('pt');
    expect(pipe.transform(afternoon, 'long')).toBe('Quinta-feira, 10\u00a0de\u00a0dezembro');
    i18n.use('en');
    expect(pipe.transform(afternoon, 'long')).toBe('Thursday, December\u00a010');
  });
});
