import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Insurance } from '../../../core/catalog/insurance';
import { toProblem } from '../../../core/http/api-problem';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Flip } from '../../../core/motion/flip';
import { Toaster } from '../../../core/toast/toaster';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { Switch } from '../../../ui/switch/switch';
import { SettingsApi } from '../settings-api';

@Component({
  selector: 'app-insurances-panel',
  template: `
    <div class="card max-w-2xl p-5 sm:p-6">
      <form class="mb-4 flex gap-2" (submit)="$event.preventDefault(); add()">
        <input
          class="input"
          maxlength="60"
          [placeholder]="'settings.addInsurance' | t"
          [value]="name()"
          (input)="name.set($any($event.target).value)"
          [attr.aria-label]="'settings.insuranceName' | t"
        />
        <button appButton type="submit" [pending]="adding()" [disabled]="!name().trim()">
          <app-icon name="plus" [size]="18" />{{ 'common.add' | t }}
        </button>
      </form>
      <ul class="divide-y divide-line" appFlip>
        @if (list.isLoading() && !list.value()) {
          @for (n of [1, 2, 3, 4]; track n) {
            <li class="py-3"><div class="skeleton h-5 w-40"></div></li>
          }
        }
        @for (i of items(); track i.id) {
          <li class="flex items-center gap-3 py-3" [attr.data-flip]="i.id">
            <span
              class="min-w-0 flex-1 truncate font-medium transition-opacity"
              [class.opacity-50]="!i.isActive"
              >{{ i.name }}</span
            >
            <app-switch
              [checked]="i.isActive"
              (checkedChange)="toggle(i, $event)"
              [label]="i.name"
            />
          </li>
        }
      </ul>
    </div>
  `,
  imports: [Button, Flip, Icon, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InsurancesPanel {
  readonly #api = inject(SettingsApi);
  readonly #catalog = inject(CatalogApi);
  readonly #toaster = inject(Toaster);
  readonly #i18n = inject(I18n);
  protected readonly list = rxResource({ stream: () => this.#catalog.insurances(true) });
  readonly #patched = signal<Map<string, Insurance>>(new Map());
  protected readonly items = computed(() => {
    const base = this.list.value() ?? [];
    const patched = this.#patched();
    const added = [...patched.values()].filter((p) => !base.some((b) => b.id === p.id));
    return [...base.map((b) => patched.get(b.id) ?? b), ...added];
  });
  protected readonly name = signal('');
  protected readonly adding = signal(false);

  protected async add(): Promise<void> {
    const name = this.name().trim();
    if (!name) return;
    this.adding.set(true);
    try {
      const created = await firstValueFrom(this.#api.createInsurance(name));
      this.#patched.update((map) => new Map(map).set(created.id, created));
      this.name.set('');
    } catch (error) {
      this.#fail(error);
    } finally {
      this.adding.set(false);
    }
  }

  protected async toggle(insurance: Insurance, isActive: boolean): Promise<void> {
    this.#patched.update((map) => new Map(map).set(insurance.id, { ...insurance, isActive }));
    try {
      const saved = await firstValueFrom(this.#api.updateInsurance({ ...insurance, isActive }));
      this.#patched.update((map) => new Map(map).set(saved.id, saved));
    } catch (error) {
      this.#patched.update((map) => new Map(map).set(insurance.id, insurance));
      this.#fail(error);
    }
  }

  #fail(error: unknown): void {
    const problem = toProblem(error);
    this.#toaster.error(this.#i18n.error(problem.code, problem.title));
  }
}
