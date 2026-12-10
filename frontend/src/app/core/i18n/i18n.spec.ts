import { TestBed } from '@angular/core/testing';
import { I18n } from './i18n';

describe('I18n', () => {
  let i18n: I18n;

  beforeEach(() => {
    localStorage.clear();
    i18n = TestBed.inject(I18n);
  });

  it('fills placeholders', () => {
    expect(i18n.t('dashboard.morning', { name: 'Sofía' })).toBe('Buen día, Sofía');
  });

  it('picks the singular or plural form by count', () => {
    expect(i18n.t('patients.visits', { count: 1 })).toBe('1 consulta');
    expect(i18n.t('patients.visits', { count: 3 })).toBe('3 consultas');
  });

  it('translates server error codes and falls back to a generic message', () => {
    expect(i18n.error('Appointment.SlotTaken')).toContain('horario');
    expect(i18n.error('Unknown.Code')).toBe(i18n.t('errors.Server.Error'));
  });

  it('switches language and remembers the choice', () => {
    i18n.use('en');
    expect(i18n.language()).toBe('en');
    expect(localStorage.getItem('clinica.language')).toBe('en');
    i18n.useDefault('pt');
    expect(i18n.language()).toBe('en');
  });

  it('returns the key when it does not exist', () => {
    expect(i18n.t('does.not.exist')).toBe('does.not.exist');
  });
});
