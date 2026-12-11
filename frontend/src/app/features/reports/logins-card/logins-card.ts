import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { pagedList } from '../../../core/http/paged-list';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Enter } from '../../../core/motion/enter';
import { Icon } from '../../../ui/icon/icon';
import { Pagination } from '../../../ui/pagination/pagination';
import { Range, ReportsApi } from '../reports-api';

@Component({
  selector: 'app-logins-card',
  template: `
    <div #top class="-mx-2 scroll-mt-20 overflow-x-auto">
      <table class="w-full min-w-[560px] text-left text-[13.5px]">
        <thead>
          <tr class="text-[12px] text-ink-3">
            <th class="px-2 py-2 font-medium">{{ 'reports.loginWhen' | t }}</th>
            <th class="px-2 py-2 font-medium">{{ 'reports.loginWho' | t }}</th>
            <th class="px-2 py-2 font-medium">{{ 'users.role' | t }}</th>
            <th class="px-2 py-2 font-medium">{{ 'reports.loginResult' | t }}</th>
            <th class="px-2 py-2 font-medium">IP</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line transition-opacity" [class.opacity-60]="list.stale()">
          @if (list.initialLoading()) {
            @for (n of [1, 2, 3, 4, 5]; track n) {
              <tr>
                <td colspan="5" class="px-2 py-2.5"><div class="skeleton h-4 w-full"></div></td>
              </tr>
            }
          }
          @for (e of list.items(); track e.id) {
            <tr [appEnter]="!list.replaced()">
              <td class="tabular px-2 py-2.5 whitespace-nowrap text-ink-2">
                {{ e.occurredAt | localDate: 'dateTime' }}
              </td>
              <td class="px-2 py-2.5">
                <span class="block font-medium">{{ e.fullName ?? '—' }}</span><span
                  class="block text-[12px] text-ink-3"
                  >{{ e.email }}</span
                >
              </td>
              <td class="px-2 py-2.5 text-ink-2">{{ e.role ? ('roles.' + e.role | t) : '—' }}</td>
              <td class="px-2 py-2.5">
                <span
                  class="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap"
                  [class]="e.succeeded ? 'text-ink-2' : 'font-medium text-danger'"
                >
                  <app-icon
                    [name]="e.succeeded ? 'check' : 'x-circle'"
                    [size]="15"
                    [class]="e.succeeded ? 'text-success' : ''"
                  />{{ (e.succeeded ? 'reports.loginOk' : 'reports.loginFailed') | t }}
                </span>
              </td>
              <td class="tabular px-2 py-2.5 text-ink-3">{{ e.ipAddress }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <app-pagination class="mt-4" [list]="list" [anchor]="top" />
  `,
  imports: [Enter, Icon, LocalDatePipe, Pagination, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginsCard {
  readonly #api = inject(ReportsApi);
  readonly range = input.required<Range>();
  protected readonly list = pagedList({
    params: () => this.range(),
    load: (range, cursor) => this.#api.logins(range, cursor),
  });
}
