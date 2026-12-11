import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { loader } from '../../../core/http/loader';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { ReportCard } from '../report-card/report-card';
import { ReportRange } from '../report-range/report-range';
import { ReportsApi } from '../reports-api';
import { SurveyCard } from '../survey-card/survey-card';

@Component({
  selector: 'app-survey-report',
  template: `
    <app-report-card
      [heading]="'reports.survey' | t"
      path="reports/survey"
      [range]="range.range()"
      [empty]="!survey.value()?.responses"
      [stale]="survey.stale()"
    >
      @if (survey.value(); as s) {
        <app-survey-card [report]="s" />
      } @else {
        <div class="skeleton h-64 w-full rounded-2xl"></div>
      }
    </app-report-card>
  `,
  imports: [ReportCard, SurveyCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurveyReport {
  readonly #api = inject(ReportsApi);
  protected readonly range = inject(ReportRange);
  protected readonly survey = loader({
    params: () => this.range.range(),
    stream: ({ params }) => this.#api.survey(params),
    keepPrevious: true,
  });
}
