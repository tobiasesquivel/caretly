import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { debounced } from '../../../core/format/debounced';
import { RelativeTimePipe } from '../../../core/format/relative-time-pipe';
import { toProblem } from '../../../core/http/api-problem';
import { saveBlob } from '../../../core/http/download';
import { pagedList } from '../../../core/http/paged-list';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Flip } from '../../../core/motion/flip';
import { InfiniteScroll } from '../../../core/motion/infinite-scroll';
import { Session } from '../../../core/session/session';
import { Toaster } from '../../../core/toast/toaster';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { EmptyState } from '../../../ui/empty-state/empty-state';
import { Icon } from '../../../ui/icon/icon';
import { PageHeader } from '../../../ui/page-header/page-header';
import { SegmentOption } from '../../../ui/segmented/segment-option';
import { Segmented } from '../../../ui/segmented/segmented';
import { StatusPill } from '../../../ui/status-pill/status-pill';
import { CreateUserSheet } from '../create-user-sheet/create-user-sheet';
import { UserSheet } from '../user-sheet/user-sheet';
import { UserRow, UsersApi } from '../users-api';

@Component({
  selector: 'app-users-page',
  templateUrl: './users-page.html',
  imports: [
    Avatar,
    Button,
    CreateUserSheet,
    EmptyState,
    Flip,
    Icon,
    InfiniteScroll,
    PageHeader,
    RelativeTimePipe,
    Segmented,
    StatusPill,
    TranslatePipe,
    UserSheet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage {
  readonly #api = inject(UsersApi);
  readonly #toaster = inject(Toaster);
  protected readonly i18n = inject(I18n);
  protected readonly session = inject(Session);

  protected readonly role = signal('all');
  protected readonly status = signal('all');
  protected readonly search = signal('');
  readonly #q = debounced(this.search, 280);
  readonly #query = computed(() => ({
    role: this.role(),
    status: this.status(),
    q: this.#q().trim(),
  }));
  protected readonly list = pagedList({
    params: () => this.#query(),
    load: (q, cursor) => this.#api.list(q, cursor),
  });
  protected readonly busy = signal<Set<string>>(new Set());
  protected readonly exporting = signal(false);
  protected readonly createOpen = signal(false);
  protected readonly detail = signal<UserRow | null>(null);
  protected readonly detailOpen = signal(false);

  protected readonly roles = computed<SegmentOption[]>(() => [
    { value: 'all', label: this.i18n.t('users.allRoles') },
    { value: 'patient', label: this.i18n.t('users.patients') },
    { value: 'specialist', label: this.i18n.t('users.specialists') },
    { value: 'admin', label: this.i18n.t('users.admins') },
  ]);
  protected readonly statuses = computed<SegmentOption[]>(() => [
    { value: 'all', label: this.i18n.t('users.anyStatus') },
    { value: 'pendingApproval', label: this.i18n.t('accountStatus.pendingApproval') },
    { value: 'active', label: this.i18n.t('accountStatus.active') },
    { value: 'disabled', label: this.i18n.t('accountStatus.disabled') },
  ]);

  protected async setStatus(
    user: UserRow,
    status: 'active' | 'disabled',
    undoable = true,
  ): Promise<void> {
    if (this.busy().has(user.id)) return;
    this.#busy(user.id, true);
    this.list.upsert({ ...user, status });
    try {
      const updated = await firstValueFrom(this.#api.setStatus(user.id, status));
      this.list.upsert(updated);
      if (this.detail()?.id === user.id) this.detail.set(updated);
      const key =
        status === 'disabled'
          ? 'users.disabled'
          : user.status === 'pendingApproval'
            ? 'users.approved'
            : 'users.enabled';
      const previous = user.status === 'pendingApproval' ? null : user.status;
      this.#toaster.success(
        this.i18n.t(key, { name: user.fullName }),
        undoable && previous && previous !== status
          ? {
              actionLabel: this.i18n.t('common.undo'),
              action: () => void this.setStatus(updated, previous as 'active' | 'disabled', false),
            }
          : {},
      );
    } catch (error) {
      this.list.upsert(user);
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.#busy(user.id, false);
    }
  }

  protected async export(): Promise<void> {
    this.exporting.set(true);
    try {
      saveBlob(await firstValueFrom(this.#api.export(this.#query())), 'usuarios.xlsx');
    } catch (error) {
      const problem = toProblem(error);
      this.#toaster.error(this.i18n.error(problem.code, problem.title));
    } finally {
      this.exporting.set(false);
    }
  }

  protected open(user: UserRow): void {
    this.detail.set(user);
    this.detailOpen.set(true);
  }

  protected onCreated(): void {
    this.list.reload();
  }

  #busy(id: string, on: boolean): void {
    this.busy.update((set) => {
      const next = new Set(set);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
