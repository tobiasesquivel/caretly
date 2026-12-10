import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { ClinicForm } from '../clinic-form/clinic-form';
import { InsurancesPanel } from '../insurances-panel/insurances-panel';
import { RecordFieldsPanel } from '../record-fields-panel/record-fields-panel';
import { SpecialtiesPanel } from '../specialties-panel/specialties-panel';

type Tab = 'clinic' | 'specialties' | 'insurances' | 'recordFields';

@Component({
  selector: 'app-settings-page',
  template: `
    <app-page-header [heading]="'settings.title' | t" [subheading]="'settings.subtitle' | t" />
    <app-segmented class="mb-6" [options]="tabs()" [(value)]="tab" />
    @for (current of [tab()]; track current) {
      <div class="step-forward">
        @switch (current) {
          @case ('clinic') {
            <app-clinic-form />
          }
          @case ('specialties') {
            <app-specialties-panel />
          }
          @case ('insurances') {
            <app-insurances-panel />
          }
          @case ('recordFields') {
            <app-record-fields-panel />
          }
        }
      </div>
    }
  `,
  imports: [
    ClinicForm,
    InsurancesPanel,
    PageHeader,
    RecordFieldsPanel,
    Segmented,
    SpecialtiesPanel,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  readonly #i18n = inject(I18n);
  protected readonly tab = signal<Tab>('clinic');
  protected readonly tabs = computed<SegmentOption<Tab>[]>(() => [
    { value: 'clinic', label: this.#i18n.t('settings.clinic'), icon: 'building' },
    { value: 'specialties', label: this.#i18n.t('settings.specialties'), icon: 'stethoscope' },
    { value: 'insurances', label: this.#i18n.t('settings.insurances'), icon: 'shield' },
    { value: 'recordFields', label: this.#i18n.t('settings.recordFields'), icon: 'clipboard' },
  ]);
}
