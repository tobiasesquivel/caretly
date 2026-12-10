import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { debounced } from '../../../core/format/debounced';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { pagedList } from '../../../core/http/paged-list';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { InfiniteScroll } from '../../../core/motion/infinite-scroll';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { EmptyState } from '../../../ui/empty-state/empty-state';
import { Icon } from '../../../ui/icon/icon';
import { PageHeader } from '../../../ui/page-header/page-header';
import { PatientsApi } from '../patients-api';

@Component({
  selector: 'app-patients-page',
  template: `
    <app-page-header [heading]="'patients.title' | t" [subheading]="'patients.subtitle' | t" />
    <label class="relative mb-6 block max-w-md">
      <app-icon
        name="search"
        [size]="18"
        class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
      />
      <input
        type="search"
        class="input pl-10"
        [placeholder]="'patients.search' | t"
        [value]="search()"
        (input)="search.set($any($event.target).value)"
      />
    </label>

    @if (list.loading() && list.items().length === 0) {
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        @for (n of [1, 2, 3, 4, 5, 6]; track n) {
          <div class="card h-[188px] p-5">
            <div class="flex gap-3">
              <div class="skeleton size-12 rounded-full"></div>
              <div class="flex-1 space-y-2">
                <div class="skeleton h-4 w-32"></div>
                <div class="skeleton h-3.5 w-24"></div>
              </div>
            </div>
            <div class="skeleton mt-5 h-16 w-full"></div>
          </div>
        }
      </div>
    } @else if (list.items().length === 0) {
      <div class="card">
        <app-empty-state
          icon="users"
          [heading]="'patients.emptyTitle' | t"
          [text]="'patients.emptyText' | t"
        />
      </div>
    } @else {
      <div
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
        [class.opacity-60]="list.loading()"
      >
        @for (p of list.items(); track p.id; let i = $index) {
          <a
            [routerLink]="['/app/pacientes', p.id]"
            class="card pressable enter group flex flex-col p-5 transition-shadow hover:shadow-raised"
            [style.--i]="i"
          >
            <span class="flex items-center gap-3">
              <app-avatar [src]="p.avatarUrl" [name]="p.fullName" [size]="48" />
              <span class="min-w-0 flex-1">
                <span class="block truncate text-[16px] font-semibold">{{ p.fullName }}</span>
                <span class="block text-[13px] text-ink-2">{{
                  'patients.visits' | t: { count: p.visits }
                }}</span>
              </span>
              <app-icon
                name="chevron-right"
                [size]="18"
                class="text-ink-3 transition-transform group-hover:translate-x-0.5"
              />
            </span>
            <span class="mt-4 space-y-1.5">
              @for (r of p.recent; track r.appointmentId) {
                <span
                  class="flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2 text-[13px]"
                >
                  <span class="truncate">{{ r.specialtyName }}</span>
                  <span class="tabular shrink-0 text-ink-2">{{
                    r.startsAt | localDate: 'date'
                  }}</span>
                </span>
              }
            </span>
          </a>
        }
      </div>
      @if (list.hasMore()) {
        <div class="mt-6 flex justify-center" (appInfiniteScroll)="list.loadMore()">
          <button
            appButton
            variant="secondary"
            [pending]="list.loadingMore()"
            (click)="list.loadMore()"
          >
            {{ 'common.loadMore' | t }}
          </button>
        </div>
      }
    }
  `,
  imports: [
    Avatar,
    Button,
    EmptyState,
    Icon,
    InfiniteScroll,
    LocalDatePipe,
    PageHeader,
    RouterLink,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientsPage {
  readonly #api = inject(PatientsApi);
  protected readonly search = signal('');
  readonly #query = debounced(this.search, 280);
  protected readonly list = pagedList({
    params: () => this.#query().trim(),
    load: (q, cursor) => this.#api.list(q, cursor),
  });
}
