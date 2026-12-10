import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { ProfileApi } from '../../../core/profile/profile-api';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { Sheet } from '../../../ui/sheet/sheet';
import { StatusPill } from '../../../ui/status-pill/status-pill';
import { UserRow } from '../users-api';

@Component({
  selector: 'app-user-sheet',
  template: `
    <app-sheet [(open)]="open" [heading]="user()?.fullName ?? ''">
      @if (user(); as u) {
        <div class="flex items-center gap-4">
          <app-avatar [src]="u.avatarUrl" [name]="u.fullName" [size]="64" />
          <div>
            <p class="text-[15px] text-ink-2">{{ 'roles.' + u.role | t }}</p>
            <app-status-pill kind="account" [status]="u.status" class="mt-1" />
          </div>
        </div>
        @if (profile.value(); as p) {
          <dl class="appear mt-5 divide-y divide-line rounded-2xl bg-sunken text-[14.5px]">
            <div class="flex justify-between gap-4 p-3.5">
              <dt class="text-ink-2">{{ 'auth.email' | t }}</dt>
              <dd class="truncate text-right font-medium">{{ p.email }}</dd>
            </div>
            <div class="flex justify-between gap-4 p-3.5">
              <dt class="text-ink-2">{{ 'auth.nationalId' | t }}</dt>
              <dd class="tabular font-medium">{{ p.nationalId }}</dd>
            </div>
            <div class="flex justify-between gap-4 p-3.5">
              <dt class="text-ink-2">{{ 'auth.birthDate' | t }}</dt>
              <dd class="font-medium">
                {{ p.birthDate | localDate: 'date' : true }} ·
                {{ 'history.age' | t: { count: p.age } }}
              </dd>
            </div>
            @if (p.phone) {
              <div class="flex justify-between gap-4 p-3.5">
                <dt class="text-ink-2">{{ 'auth.phone' | t }}</dt>
                <dd class="font-medium">{{ p.phone }}</dd>
              </div>
            }
            @if (p.insurance) {
              <div class="flex justify-between gap-4 p-3.5">
                <dt class="text-ink-2">{{ 'auth.insurance' | t }}</dt>
                <dd class="text-right font-medium">
                  {{ p.insurance.name }}{{ p.insuranceNumber ? ' · ' + p.insuranceNumber : '' }}
                </dd>
              </div>
            }
            @if (p.specialties.length) {
              <div class="flex justify-between gap-4 p-3.5">
                <dt class="text-ink-2">{{ 'auth.specialties' | t }}</dt>
                <dd class="text-right font-medium">{{ specialtyNames(p.specialties) }}</dd>
              </div>
            }
            <div class="flex justify-between gap-4 p-3.5">
              <dt class="text-ink-2">{{ 'users.since' | t: { date: '' } }}</dt>
              <dd class="font-medium">{{ p.createdAt | localDate: 'date' }}</dd>
            </div>
          </dl>
          @if (p.bio) {
            <p class="mt-4 text-[14px] text-ink-2">{{ p.bio }}</p>
          }
          @if (p.secondImageUrl) {
            <div class="mt-4 flex gap-3">
              <img
                [src]="p.avatarUrl"
                alt=""
                class="size-24 rounded-2xl object-cover"
                width="96"
                height="96"
              />
              <img
                [src]="p.secondImageUrl"
                alt=""
                class="size-24 rounded-2xl object-cover"
                width="96"
                height="96"
              />
            </div>
          }
          @if (u.role === 'patient') {
            <a
              appButton
              variant="tinted"
              class="mt-5"
              [routerLink]="['/app/pacientes', u.id]"
              (click)="open.set(false)"
            >
              <app-icon name="clipboard" [size]="18" />{{ 'users.viewHistory' | t }}
            </a>
          }
        } @else {
          <div class="mt-5 space-y-2">
            <div class="skeleton h-12 w-full rounded-2xl"></div>
            <div class="skeleton h-12 w-full rounded-2xl"></div>
            <div class="skeleton h-12 w-full rounded-2xl"></div>
          </div>
        }
      }
    </app-sheet>
  `,
  imports: [Avatar, Button, Icon, LocalDatePipe, RouterLink, Sheet, StatusPill, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserSheet {
  readonly #api = inject(ProfileApi);
  readonly user = input<UserRow | null>(null);
  readonly open = model(false);
  protected readonly profile = rxResource({
    params: () => (this.open() ? this.user()?.id : undefined),
    stream: ({ params }) => this.#api.user(params!),
  });

  protected specialtyNames(list: { name: string }[]): string {
    return list.map((s) => s.name).join(', ');
  }
}
