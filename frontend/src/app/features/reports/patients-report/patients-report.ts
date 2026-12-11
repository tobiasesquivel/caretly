import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BarChart } from '../../../ui/charts/bar-chart';
import { LineChart } from '../../../ui/charts/line-chart';
import { ReportCard } from '../report-card/report-card';
import { reportDays, reportPoints, reportRows } from '../report-range/report-loaders';
import { ReportRange } from '../report-range/report-range';

@Component({
  selector: 'app-patients-report',
  template: `
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <app-report-card
        [heading]="'reports.visits' | t"
        path="reports/visits"
        [range]="range.range()"
        [rows]="rows(visits.value())"
        [chart]="visitsChart()"
        [empty]="!visits.value()?.length"
        [stale]="visits.stale()"
      >
        @if (visits.value(); as points) {
          <app-line-chart #visitsChart [points]="points" color="var(--success)" />
        } @else {
          <div class="skeleton h-[220px] w-full rounded-2xl"></div>
        }
      </app-report-card>

      <app-report-card
        [heading]="'reports.patientsBySpecialty' | t"
        path="reports/patients-by-specialty"
        [range]="range.range()"
        [rows]="rows(patients.value())"
        [chart]="patientsChart()"
        [empty]="!patients.value()?.length"
        [stale]="patients.stale()"
      >
        @if (patients.value(); as points) {
          <app-bar-chart #patientsChart [points]="points" color="var(--sky)" />
        } @else {
          <div class="skeleton h-56 w-full rounded-2xl"></div>
        }
      </app-report-card>
    </div>
  `,
  imports: [BarChart, LineChart, ReportCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientsReport {
  protected readonly range = inject(ReportRange);
  protected readonly visitsChart = viewChild<LineChart>('visitsChart');
  protected readonly patientsChart = viewChild<BarChart>('patientsChart');
  protected readonly visits = reportDays('visits');
  protected readonly patients = reportPoints('patients-by-specialty');
  protected readonly rows = reportRows;
}
