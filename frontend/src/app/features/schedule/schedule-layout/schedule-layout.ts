import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SectionLink } from '../../../ui/section-nav/section-link';
import { SectionNav } from '../../../ui/section-nav/section-nav';
import { ScheduleDraft } from '../schedule-draft/schedule-draft';

@Component({
  selector: 'app-schedule-layout',
  template: `
    <app-page-header [heading]="'schedule.title' | t" [subheading]="'schedule.subtitle' | t" />
    <app-section-nav class="mb-6" [links]="sections()" [label]="'schedule.title' | t" />
    <router-outlet />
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
export class ScheduleLayout {
  readonly #i18n = inject(I18n);
  protected readonly draft = inject(ScheduleDraft);
  protected readonly sections = computed<SectionLink[]>(() =>
    (
      [
        ['semana', 'weekly'],
        ['ausencias', 'timeOff'],
        ['duracion', 'offerings'],
      ] as const
    ).map(([path, key]) => ({ path, label: this.#i18n.t('schedule.' + key) })),
  );
}
