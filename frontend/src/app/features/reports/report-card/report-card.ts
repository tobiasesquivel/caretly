import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Clinic } from '../../../core/clinic/clinic';
import { toProblem } from '../../../core/http/api-problem';
import { saveBlob } from '../../../core/http/download';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Tooltip } from '../../../core/motion/tooltip';
import { Toaster } from '../../../core/toast/toaster';
import { svgToPngBlob } from '../../../ui/charts/export-svg';
import { Icon } from '../../../ui/icon/icon';
import { Spinner } from '../../../ui/spinner/spinner';
import { Range, ReportsApi } from '../reports-api';
import { buildReportPdf } from './report-pdf';

@Component({
  selector: 'app-report-card',
  template: `
    <section class="card flex h-full flex-col p-5 sm:p-6">
      <header class="mb-4 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="text-[17px] font-semibold tracking-tight">{{ heading() }}</h2>
          @if (caption()) {
            <p class="mt-0.5 text-[13px] text-ink-2">{{ caption() }}</p>
          }
        </div>
        <div class="flex shrink-0 gap-1">
          @for (action of actions; track action.kind) {
            <button
              type="button"
              class="pressable grid size-9 place-items-center rounded-[10px] text-ink-2 hover:bg-sunken hover:text-ink disabled:opacity-40"
              [appTooltip]="action.label | t"
              [attr.aria-label]="action.label | t"
              [disabled]="busy() !== null || empty()"
              (click)="run(action.kind)"
            >
              @if (busy() === action.kind) {
                <app-spinner [size]="16" />
              } @else {
                <app-icon [name]="action.icon" [size]="18" />
              }
            </button>
          }
        </div>
      </header>
      <div class="min-h-0 flex-1 transition-opacity" [class.opacity-60]="stale()">
        <ng-content />
      </div>
    </section>
  `,
  imports: [Icon, Spinner, Tooltip, TranslatePipe],
  host: { class: 'block min-w-0' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportCard {
  readonly #api = inject(ReportsApi);
  readonly #clinic = inject(Clinic);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  readonly heading = input.required<string>();
  readonly caption = input('');
  readonly path = input.required<string>();
  readonly range = input<Range | null>(null);
  readonly rows = input<[string, string][]>([]);
  readonly chart = input<{ element(): SVGSVGElement } | null | undefined>(null);
  readonly empty = input(false);
  readonly stale = input(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly actions = [
    { kind: 'xlsx', icon: 'download', label: 'common.exportExcel' },
    { kind: 'pdf', icon: 'file', label: 'common.downloadPdf' },
    { kind: 'png', icon: 'image', label: 'common.downloadPng' },
  ];

  protected async run(kind: string): Promise<void> {
    this.busy.set(kind);
    const name = this.path().split('/').pop() ?? 'informe';
    try {
      if (kind === 'xlsx') {
        saveBlob(await firstValueFrom(this.#api.excel(this.path(), this.range())), `${name}.xlsx`);
        return;
      }
      const svg = this.chart()?.element() ?? null;
      const image = svg ? await svgToPngBlob(svg) : null;
      if (kind === 'png') {
        if (image) saveBlob(image, `${name}.png`);
        return;
      }
      const range = this.range();
      const pdf = await buildReportPdf({
        clinic: this.#clinic.name(),
        title: this.heading(),
        subtitle: range
          ? `${range.from} → ${range.to}`
          : new Date().toLocaleDateString(this.#i18n.locale()),
        image,
        rows: this.rows(),
        brand: this.#clinic.settings()?.brandColor ?? '#0A6CF1',
      });
      saveBlob(pdf, `${name}.pdf`);
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.#i18n.error(problem.code, problem.title));
    } finally {
      this.busy.set(null);
    }
  }
}
