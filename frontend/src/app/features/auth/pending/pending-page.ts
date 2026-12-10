import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';

@Component({
  selector: 'app-pending-page',
  template: `
    <div class="card appear p-8 text-center shadow-raised sm:p-10">
      <span
        class="pop mx-auto grid size-16 place-items-center rounded-full bg-warning-soft text-warning"
      >
        <app-icon name="clock" [size]="30" />
      </span>
      <h1 class="mt-5 text-[26px] font-semibold tracking-[-0.022em]">
        {{ 'auth.pendingTitle' | t }}
      </h1>
      <p class="mx-auto mt-2 max-w-sm text-ink-2">{{ 'auth.pendingText' | t }}</p>
      <a appButton routerLink="/ingresar" variant="secondary" class="mt-7">{{
        'auth.backToLogin' | t
      }}</a>
    </div>
  `,
  imports: [Button, Icon, RouterLink, TranslatePipe],
  host: { class: 'block w-full max-w-[460px]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PendingPage {}
