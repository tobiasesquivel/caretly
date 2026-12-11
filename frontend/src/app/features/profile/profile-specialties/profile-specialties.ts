import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { loader } from '../../../core/http/loader';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { ProfileStore } from '../profile-store/profile-store';

@Component({
  selector: 'app-profile-specialties',
  template: `
    <section class="card max-w-2xl p-5 sm:p-6">
      <h2 class="title mb-1">{{ 'profile.specialties' | t }}</h2>
      <p class="mb-4 text-[13.5px] text-ink-2">{{ 'auth.specialtiesHint' | t }}</p>
      @if (specialties.value() && store.profile()) {
        <div class="flex flex-wrap gap-2">
          @for (s of specialties.value() ?? []; track s.id) {
            <button
              type="button"
              (click)="toggle(s.id)"
              [attr.aria-pressed]="chosen().includes(s.id)"
              class="pressable inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 transition-colors"
              [class.bg-brand]="chosen().includes(s.id)"
              [class.text-brand-ink]="chosen().includes(s.id)"
              [class.ring-transparent]="chosen().includes(s.id)"
              [class.ring-line-strong]="!chosen().includes(s.id)"
            >
              <app-icon [name]="s.icon" [size]="15" />{{ s.name }}
            </button>
          }
        </div>
      } @else {
        <div class="flex flex-wrap gap-2">
          @for (n of [1, 2, 3, 4, 5]; track n) {
            <div class="skeleton h-9 w-28 rounded-full"></div>
          }
        </div>
      }
      @if (dirty()) {
        <div class="appear mt-4 flex justify-end" animate.leave="banner-leave">
          <button
            appButton
            [pending]="saving()"
            [disabled]="chosen().length === 0"
            (click)="save()"
          >
            {{ 'common.save' | t }}
          </button>
        </div>
      }
    </section>
  `,
  imports: [Button, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSpecialties {
  readonly #api = inject(ProfileApi);
  readonly #catalog = inject(CatalogApi);
  protected readonly store = inject(ProfileStore);
  protected readonly specialties = loader({ stream: () => this.#catalog.specialties() });
  protected readonly chosen = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly dirty = computed(() => {
    const current = (this.store.profile()?.specialties ?? [])
      .map((s) => s.specialtyId)
      .sort()
      .join();
    return current !== [...this.chosen()].sort().join();
  });

  constructor() {
    effect(() => {
      const profile = this.store.profile();
      if (profile) this.chosen.set(profile.specialties.map((s) => s.specialtyId));
    });
  }

  protected toggle(id: string): void {
    this.chosen.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }

  protected async save(): Promise<void> {
    const profile = this.store.profile();
    if (!profile) return;
    this.saving.set(true);
    try {
      const minutes = new Map(profile.specialties.map((s) => [s.specialtyId, s.minutes]));
      const offerings = await firstValueFrom(
        this.#api.offerings(
          this.chosen().map((specialtyId) => ({
            specialtyId,
            minutes: minutes.get(specialtyId) ?? null,
          })),
        ),
      );
      this.store.set({ ...profile, specialties: offerings });
      this.store.saved();
    } catch (error) {
      this.store.fail(error);
    } finally {
      this.saving.set(false);
    }
  }
}
