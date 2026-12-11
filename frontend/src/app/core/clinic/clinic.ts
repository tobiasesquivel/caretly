import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Service, computed, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { I18n } from '../i18n/i18n';
import { productName } from '../product-name';
import { ClinicSettings } from './clinic-settings';

const BRAND_KEY = 'clinica.brand';

@Service()
export class Clinic {
  readonly #http = inject(HttpClient);
  readonly #document = inject(DOCUMENT);
  readonly #title = inject(Title);
  readonly #i18n = inject(I18n);
  readonly #settings = signal<ClinicSettings | null>(null);

  readonly settings = this.#settings.asReadonly();
  readonly name = computed(() => this.#settings()?.name ?? 'Clínica');
  readonly timeZone = computed(
    () => this.#settings()?.timeZone ?? 'America/Argentina/Buenos_Aires',
  );

  constructor() {
    effect(() => {
      const settings = this.#settings();
      if (!settings) {
        return;
      }
      const root = this.#document.documentElement;
      root.style.setProperty('--brand', settings.brandColor);
      root.style.setProperty('--brand-ink', this.#inkFor(settings.brandColor));
      this.#title.setTitle(`${settings.name} · ${productName}`);
      this.#i18n.useDefault(settings.defaultLanguage);
      try {
        localStorage.setItem(BRAND_KEY, settings.brandColor);
      } catch {}
    });
  }

  async load(): Promise<void> {
    try {
      this.#settings.set(await firstValueFrom(this.#http.get<ClinicSettings>('/api/v1/clinic')));
    } catch {
      this.#settings.set(null);
    }
  }

  set(settings: ClinicSettings): void {
    this.#settings.set(settings);
  }

  #inkFor(hex: string): string {
    const value = Number.parseInt(hex.slice(1), 16);
    const channel = (shift: number) => {
      const c = ((value >> shift) & 255) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
    return luminance > 0.45 ? '#0B1220' : '#FFFFFF';
  }
}
