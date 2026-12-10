import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SectionLink } from '../../../ui/section-nav/section-link';
import { SectionNav } from '../../../ui/section-nav/section-nav';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

const SECTIONS = [
  ['clinica', 'brand', 'groupClinic'],
  ['contacto', 'contact', 'groupClinic'],
  ['region', 'locale', 'groupClinic'],
  ['horarios', 'hours', 'groupClinic'],
  ['turnos', 'rules', 'groupCare'],
  ['especialidades', 'specialties', 'groupCare'],
  ['obras-sociales', 'insurances', 'groupCare'],
  ['registro-clinico', 'recordFields', 'groupCare'],
  ['acceso', 'access', 'groupAccess'],
] as const;

@Component({
  selector: 'app-settings-layout',
  template: `
    <app-page-header [heading]="'settings.title' | t" [subheading]="'settings.subtitle' | t" />
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <app-section-nav [links]="sections()" [label]="'settings.title' | t" [vertical]="true" />
      <div class="min-w-0">
        <router-outlet />
      </div>
    </div>
    @if (draft.dirty()) {
      <div
        class="save-bar material fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30 mx-auto flex max-w-xl items-center gap-3 rounded-2xl p-2.5 pl-4 shadow-overlay ring-1 ring-line lg:bottom-6 lg:left-[calc(268px+24px)]"
        animate.leave="toast-leave"
      >
        <span class="flex-1 text-[14px] font-medium">{{ 'schedule.unsaved' | t }}</span>
        <button appButton variant="ghost" size="sm" (click)="draft.discard()">
          {{ 'common.cancel' | t }}
        </button>
        <button appButton size="sm" [pending]="draft.saving()" (click)="draft.save()">
          {{ 'common.save' | t }}
        </button>
      </div>
    }
  `,
  imports: [Button, PageHeader, RouterOutlet, SectionNav, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsLayout {
  readonly #i18n = inject(I18n);
  protected readonly draft = inject(ClinicDraft);
  protected readonly sections = computed<SectionLink[]>(() =>
    SECTIONS.map(([path, key, group]) => ({
      path,
      label: this.#i18n.t('settings.' + key),
      group: this.#i18n.t('settings.' + group),
    })),
  );
}
