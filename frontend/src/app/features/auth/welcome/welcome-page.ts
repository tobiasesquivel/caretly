import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Clinic } from '../../../core/clinic/clinic';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Session } from '../../../core/session/session';
import { ClinicMark } from '../../../layout/clinic-mark/clinic-mark';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { Stars } from '../../../ui/stars/stars';
import { Backdrop } from '../backdrop/backdrop';

@Component({
  selector: 'app-welcome-page',
  templateUrl: './welcome-page.html',
  imports: [Backdrop, Button, ClinicMark, Icon, RouterLink, Stars, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {
  readonly #catalog = inject(CatalogApi);
  readonly #i18n = inject(I18n);
  protected readonly clinic = inject(Clinic);
  protected readonly session = inject(Session);
  protected readonly specialties = rxResource({ stream: () => this.#catalog.specialties() });

  protected readonly hours = computed(() => {
    const settings = this.clinic.settings();
    if (!settings) {
      return [];
    }
    const format = new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const order = [1, 2, 3, 4, 5, 6, 0];
    return order.map((day) => {
      const row = settings.openingHours.find((h) => h.day === day)!;
      const name = format.format(new Date(Date.UTC(2024, 0, 7 + day)));
      return { day, name: name.charAt(0).toUpperCase() + name.slice(1), row };
    });
  });

  protected readonly preview = computed(() => {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    return new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  });
}
