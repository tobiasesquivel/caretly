import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { loader } from '../../../core/http/loader';
import { RouterLink } from '@angular/router';
import { Clinic } from '../../../core/clinic/clinic';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { saveBlob } from '../../../core/http/download';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { SharedElement } from '../../../core/motion/shared-element';
import { Session } from '../../../core/session/session';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { EmptyState } from '../../../ui/empty-state/empty-state';
import { Icon } from '../../../ui/icon/icon';
import { PatientsApi } from '../patients-api';
import { PatientsMemory } from '../patients-memory';
import { buildHistoryPdf } from './history-pdf';

@Component({
  selector: 'app-history-page',
  templateUrl: './history-page.html',
  imports: [
    Avatar,
    Button,
    EmptyState,
    Icon,
    LocalDatePipe,
    RouterLink,
    SharedElement,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage {
  readonly #api = inject(PatientsApi);
  readonly #clinic = inject(Clinic);
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(Session);
  readonly id = input<string>();
  readonly #memory = inject(PatientsMemory);

  protected readonly history = loader({
    params: () => ({ id: this.id() ?? null }),
    stream: ({ params }) => this.#api.history(params.id),
  });
  protected readonly mine = computed(() => !this.id());
  protected readonly sharedKey = computed(() => (this.id() ? `/app/pacientes/${this.id()}` : ''));
  protected readonly person = computed(
    () => this.history.value()?.patient ?? this.#memory.find(this.id()),
  );
  protected readonly exporting = signal(false);
  protected readonly age = computed(() => {
    const birth = this.history.value()?.patient.birthDate;
    if (!birth) return 0;
    const b = new Date(birth + 'T12:00:00Z');
    const now = new Date();
    return (
      now.getUTCFullYear() -
      b.getUTCFullYear() -
      (now < new Date(Date.UTC(now.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate())) ? 1 : 0)
    );
  });

  protected async exportPdf(): Promise<void> {
    const history = this.history.value();
    if (!history) return;
    this.exporting.set(true);
    try {
      const t = (key: string, params?: Record<string, string | number>) => this.i18n.t(key, params);
      const date = new Intl.DateTimeFormat(this.i18n.locale(), {
        dateStyle: 'medium',
        timeZone: this.#clinic.timeZone(),
      });
      const birth = new Intl.DateTimeFormat(this.i18n.locale(), {
        dateStyle: 'medium',
        timeZone: 'UTC',
      });
      const blob = await buildHistoryPdf(
        history,
        this.#clinic.settings(),
        {
          title: t('history.pdfTitle'),
          issued: t('history.issued', { date: date.format(new Date()) }),
          nationalId: t('history.nationalId', { value: history.patient.nationalId }),
          insurance: t('auth.insurance'),
          birthDate: `${t('auth.birthDate')}: ${birth.format(new Date(history.patient.birthDate + 'T12:00:00Z'))}`,
          review: t('appointments.review'),
          empty: t('history.emptyTitle'),
          yes: t('common.yes'),
          no: t('common.no'),
        },
        (iso) => date.format(new Date(iso)),
      );
      const name = history.patient.fullName
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, '-')
        .toLowerCase();
      saveBlob(blob, `historia-clinica-${name}.pdf`);
    } finally {
      this.exporting.set(false);
    }
  }
}
