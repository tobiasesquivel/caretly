import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SectionLink } from '../../../ui/section-nav/section-link';
import { SectionNav } from '../../../ui/section-nav/section-nav';
import { Segmented } from '../../../ui/segmented/segmented';
import { ReportRange } from '../report-range/report-range';

@Component({
  selector: 'app-reports-layout',
  template: `
    <app-page-header [heading]="'reports.title' | t" [subheading]="'reports.subtitle' | t" />
    <app-section-nav class="mb-6" [links]="sections()" [label]="'reports.title' | t" />
    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <app-segmented
        [options]="range.presets()"
        [(value)]="range.preset"
        [label]="'reports.period' | t"
      />
      @if (range.preset() === 'custom') {
        <div class="appear flex items-center gap-2" animate.leave="fade-leave">
          <input
            type="date"
            class="input h-10 w-auto"
            [value]="range.customFrom()"
            (change)="range.customFrom.set($any($event.target).value)"
            [attr.aria-label]="'reports.from' | t"
          />
          <span class="text-ink-3">→</span>
          <input
            type="date"
            class="input h-10 w-auto"
            [value]="range.customTo()"
            (change)="range.customTo.set($any($event.target).value)"
            [attr.aria-label]="'reports.to' | t"
          />
        </div>
      }
    </div>
    <router-outlet />
  `,
  imports: [PageHeader, RouterOutlet, SectionNav, Segmented, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsLayout {
  readonly #i18n = inject(I18n);
  protected readonly range = inject(ReportRange);
  protected readonly sections = computed<SectionLink[]>(() =>
    (
      [
        ['resumen', 'overview'],
        ['turnos', 'appointments'],
        ['profesionales', 'specialists'],
        ['pacientes', 'patients'],
        ['encuestas', 'survey'],
        ['ingresos', 'logins'],
      ] as const
    ).map(([path, key]) => ({ path, label: this.#i18n.t('reports.sections.' + key) })),
  );
}
