import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { LoginsCard } from '../logins-card/logins-card';
import { ReportCard } from '../report-card/report-card';
import { ReportRange } from '../report-range/report-range';

@Component({
  selector: 'app-logins-report',
  template: `
    <app-report-card [heading]="'reports.logins' | t" path="reports/logins" [range]="range.range()">
      <app-logins-card [range]="range.range()" />
    </app-report-card>
  `,
  imports: [LoginsCard, ReportCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginsReport {
  protected readonly range = inject(ReportRange);
}
