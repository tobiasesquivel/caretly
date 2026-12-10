import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { Switch } from '../../../ui/switch/switch';
import { AppointmentsApi, RecordField, RecordFieldKind } from '../../appointments';
import { SettingsApi } from '../settings-api';

@Component({
  selector: 'app-record-fields-panel',
  template: `
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px]">
      <section class="card p-5 sm:p-6">
        <p class="mb-4 text-[14px] text-ink-2">{{ 'settings.recordFieldsHint' | t }}</p>
        <ul class="divide-y divide-line">
          @if (list.isLoading() && !list.value()) {
            @for (n of [1, 2, 3]; track n) {
              <li class="py-3"><div class="skeleton h-5 w-48"></div></li>
            }
          }
          @for (f of items(); track f.id) {
            <li class="flex items-center gap-3 py-3">
              <span class="grid size-9 place-items-center rounded-xl bg-sky-soft text-sky"
                ><app-icon [name]="kindIcon(f.kind)" [size]="17"
              /></span>
              <span class="min-w-0 flex-1 transition-opacity" [class.opacity-50]="!f.isActive">
                <span class="block truncate font-medium">{{ f.label }}</span>
                <span class="block text-[12.5px] text-ink-2">
                  {{ 'settings.kind' + capital(f.kind) | t }}
                  @if (f.min !== null || f.max !== null) {
                    · {{ f.min ?? '–' }} a {{ f.max ?? '–' }}
                  }
                  {{ f.unit ? ' · ' + f.unit : '' }}
                </span>
              </span>
              <app-switch
                [checked]="f.isActive"
                (checkedChange)="toggle(f, $event)"
                [label]="f.label"
              />
            </li>
          }
        </ul>
      </section>
      <section class="card h-fit p-5 sm:p-6">
        <h2 class="title mb-4">{{ 'settings.addField' | t }}</h2>
        <form (submit)="$event.preventDefault(); add()" novalidate>
          <label class="mb-3 block">
            <span class="mb-1.5 block text-[13px] font-medium text-ink-2">{{
              'settings.fieldLabel' | t
            }}</span>
            <input
              class="input"
              maxlength="60"
              [value]="label()"
              (input)="label.set($any($event.target).value)"
            />
          </label>
          <p class="mb-1.5 text-[13px] font-medium text-ink-2">{{ 'settings.fieldKind' | t }}</p>
          <app-segmented
            class="mb-3"
            [options]="kinds()"
            [(value)]="kind"
            size="sm"
            [stretch]="true"
          />
          @if (kind() === 'number' || kind() === 'range') {
            <div class="appear mb-3 grid grid-cols-3 gap-2">
              <label
                ><span class="mb-1 block text-[12px] text-ink-2">{{ 'settings.min' | t }}</span
                ><input
                  type="number"
                  class="input tabular h-10"
                  [value]="min()"
                  (input)="min.set($any($event.target).value)"
              /></label>
              <label
                ><span class="mb-1 block text-[12px] text-ink-2">{{ 'settings.max' | t }}</span
                ><input
                  type="number"
                  class="input tabular h-10"
                  [value]="max()"
                  (input)="max.set($any($event.target).value)"
              /></label>
              <label
                ><span class="mb-1 block text-[12px] text-ink-2">{{ 'settings.unit' | t }}</span
                ><input
                  class="input h-10"
                  maxlength="16"
                  [value]="unit()"
                  (input)="unit.set($any($event.target).value)"
              /></label>
            </div>
          }
          <button
            appButton
            type="submit"
            [block]="true"
            [pending]="adding()"
            [disabled]="!label().trim()"
          >
            <app-icon name="plus" [size]="18" />{{ 'common.add' | t }}
          </button>
        </form>
      </section>
    </div>
  `,
  imports: [Button, Icon, Segmented, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecordFieldsPanel {
  readonly #api = inject(SettingsApi);
  readonly #appointments = inject(AppointmentsApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly list = rxResource({ stream: () => this.#appointments.recordFields(true) });
  readonly #patched = signal<Map<string, RecordField>>(new Map());
  protected readonly items = computed(() => {
    const base = this.list.value() ?? [];
    const patched = this.#patched();
    const added = [...patched.values()].filter((p) => !base.some((b) => b.id === p.id));
    return [...base.map((b) => patched.get(b.id) ?? b), ...added];
  });
  protected readonly kinds = computed<SegmentOption<RecordFieldKind>[]>(() =>
    (['text', 'number', 'range', 'boolean'] as const).map((k) => ({
      value: k,
      label: this.#i18n.t('settings.kind' + this.capital(k)),
    })),
  );
  protected readonly label = signal('');
  protected readonly kind = signal<RecordFieldKind>('range');
  protected readonly min = signal('0');
  protected readonly max = signal('100');
  protected readonly unit = signal('');
  protected readonly adding = signal(false);

  protected capital(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  protected kindIcon(kind: RecordFieldKind): string {
    return { text: 'pencil', number: 'activity', range: 'filter', boolean: 'check-circle' }[kind];
  }

  protected async add(): Promise<void> {
    const numeric = this.kind() === 'number' || this.kind() === 'range';
    this.adding.set(true);
    try {
      const created = await firstValueFrom(
        this.#api.createField({
          label: this.label().trim(),
          kind: this.kind(),
          min: numeric && this.min() !== '' ? Number(this.min()) : null,
          max: numeric && this.max() !== '' ? Number(this.max()) : null,
          unit: numeric ? this.unit().trim() || null : null,
        }),
      );
      this.#patched.update((map) => new Map(map).set(created.id, created));
      this.label.set('');
      this.unit.set('');
    } catch (error) {
      this.#fail(error);
    } finally {
      this.adding.set(false);
    }
  }

  protected async toggle(field: RecordField, isActive: boolean): Promise<void> {
    this.#patched.update((map) => new Map(map).set(field.id, { ...field, isActive }));
    try {
      const saved = await firstValueFrom(this.#api.updateField({ ...field, isActive }));
      this.#patched.update((map) => new Map(map).set(saved.id, saved));
    } catch (error) {
      this.#patched.update((map) => new Map(map).set(field.id, field));
      this.#fail(error);
    }
  }

  #fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.#i18n.error(problem.code, problem.title));
  }
}
