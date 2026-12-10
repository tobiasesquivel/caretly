import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Specialty } from '../../../core/catalog/specialty';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { Sheet } from '../../../ui/sheet/sheet';
import { Switch } from '../../../ui/switch/switch';
import { SettingsApi } from '../settings-api';

const ICONS = [
  'heart',
  'baby',
  'eye',
  'ear',
  'bone',
  'brain',
  'tooth',
  'skin',
  'stethoscope',
  'lungs',
  'pill',
  'activity',
];

@Component({
  selector: 'app-specialties-panel',
  template: `
    <div class="mb-4 flex justify-end">
      <button appButton (click)="edit(null)">
        <app-icon name="plus" [size]="18" />{{ 'settings.addSpecialty' | t }}
      </button>
    </div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      @if (list.isLoading() && !list.value()) {
        @for (n of [1, 2, 3, 4, 5, 6]; track n) {
          <div class="card h-[104px] p-4">
            <div class="flex gap-3">
              <div class="skeleton size-11 rounded-2xl"></div>
              <div class="flex-1 space-y-2">
                <div class="skeleton h-4 w-32"></div>
                <div class="skeleton h-3.5 w-20"></div>
              </div>
            </div>
          </div>
        }
      }
      @for (s of items(); track s.id; let i = $index) {
        <button
          type="button"
          class="card pressable enter flex items-center gap-3 p-4 text-left transition-[box-shadow,opacity] hover:shadow-raised"
          [class.opacity-55]="!s.isActive"
          [style.--i]="i"
          (click)="edit(s)"
        >
          <span
            class="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand"
            ><app-icon [name]="s.icon" [size]="22"
          /></span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-semibold">{{ s.name }}</span>
            <span class="block text-[12.5px] text-ink-2"
              >{{ 'settings.specialistCount' | t: { count: s.specialistCount } }} ·
              {{ 'common.minutes' | t: { count: s.defaultMinutes } }}</span
            >
          </span>
          @if (!s.isActive) {
            <span class="rounded-full bg-sunken px-2 py-0.5 text-[11.5px] text-ink-2">{{
              'common.inactive' | t
            }}</span>
          }
        </button>
      }
    </div>

    <app-sheet
      [(open)]="open"
      [heading]="(draft().id ? 'common.edit' : 'settings.addSpecialty') | t"
    >
      <form (submit)="$event.preventDefault(); save()" novalidate>
        <label class="mb-4 block">
          <span class="mb-1.5 block text-[13px] font-medium text-ink-2">{{
            'settings.specialtyName' | t
          }}</span>
          <input
            class="input"
            maxlength="60"
            required
            [value]="draft().name"
            (input)="patch({ name: $any($event.target).value })"
          />
        </label>
        <label class="mb-4 block">
          <span class="mb-1.5 block text-[13px] font-medium text-ink-2">{{
            'settings.description' | t
          }}</span>
          <textarea
            class="input"
            rows="2"
            maxlength="280"
            [value]="draft().description ?? ''"
            (input)="patch({ description: $any($event.target).value || null })"
          ></textarea>
        </label>
        <p class="mb-2 text-[13px] font-medium text-ink-2">{{ 'settings.icon' | t }}</p>
        <div class="mb-4 grid grid-cols-6 gap-2">
          @for (icon of icons; track icon) {
            <button
              type="button"
              (click)="patch({ icon })"
              class="pressable grid h-12 place-items-center rounded-control transition-colors"
              [class.bg-brand]="draft().icon === icon"
              [class.text-brand-ink]="draft().icon === icon"
              [class.bg-sunken]="draft().icon !== icon"
              [attr.aria-pressed]="draft().icon === icon"
              [attr.aria-label]="icon"
            >
              <app-icon [name]="icon" [size]="22" />
            </button>
          }
        </div>
        <label class="mb-4 flex items-center justify-between gap-4">
          <span class="text-[15px]">{{ 'settings.defaultMinutes' | t }}</span>
          <input
            type="number"
            min="5"
            max="240"
            step="5"
            class="input tabular h-10 w-24 text-right"
            [value]="draft().defaultMinutes"
            (input)="patch({ defaultMinutes: +$any($event.target).value })"
          />
        </label>
        @if (draft().id) {
          <div class="mb-4 flex items-center justify-between gap-4">
            <span class="text-[15px]">{{ 'common.active' | t }}</span>
            <app-switch
              [checked]="draft().isActive"
              (checkedChange)="patch({ isActive: $event })"
            />
          </div>
        }
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button appButton type="button" variant="secondary" (click)="open.set(false)">
            {{ 'common.cancel' | t }}
          </button>
          <button appButton type="submit" [pending]="pending()" [disabled]="!draft().name.trim()">
            {{ 'common.save' | t }}
          </button>
        </div>
      </form>
    </app-sheet>
  `,
  imports: [Button, Icon, Sheet, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecialtiesPanel {
  readonly #api = inject(SettingsApi);
  readonly #catalog = inject(CatalogApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly icons = ICONS;
  protected readonly list = rxResource({ stream: () => this.#catalog.specialties(true) });
  readonly #patched = signal<Map<string, Specialty>>(new Map());
  protected readonly items = computed(() => {
    const base = this.list.value() ?? [];
    const patched = this.#patched();
    const merged = base.map((s) => patched.get(s.id) ?? s);
    const added = [...patched.values()].filter((p) => !base.some((b) => b.id === p.id));
    return [...merged, ...added].sort((a, b) => a.name.localeCompare(b.name));
  });
  protected readonly open = signal(false);
  protected readonly pending = signal(false);
  protected readonly draft = signal<Specialty>(this.#blank());

  protected edit(specialty: Specialty | null): void {
    this.draft.set(specialty ? { ...specialty } : this.#blank());
    this.open.set(true);
  }

  protected patch(changes: Partial<Specialty>): void {
    this.draft.update((d) => ({ ...d, ...changes }));
  }

  protected async save(): Promise<void> {
    const d = this.draft();
    this.pending.set(true);
    try {
      const saved = await firstValueFrom(
        d.id
          ? this.#api.updateSpecialty(d)
          : this.#api.createSpecialty({
              name: d.name.trim(),
              description: d.description,
              icon: d.icon,
              defaultMinutes: d.defaultMinutes,
            }),
      );
      this.#patched.update((map) => new Map(map).set(saved.id, saved));
      this.open.set(false);
      this.#toaster.success(this.#i18n.t('common.saved'));
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.#i18n.error(problem.code, problem.title));
    } finally {
      this.pending.set(false);
    }
  }

  #blank(): Specialty {
    return {
      id: '',
      name: '',
      description: null,
      icon: 'stethoscope',
      defaultMinutes: 30,
      isActive: true,
      specialistCount: 0,
      version: 0,
    };
  }
}
