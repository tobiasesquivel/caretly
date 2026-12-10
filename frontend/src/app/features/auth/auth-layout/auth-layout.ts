import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ClinicMark } from '../../../layout/clinic-mark/clinic-mark';
import { Backdrop } from '../backdrop/backdrop';

@Component({
  selector: 'app-auth-layout',
  template: `
    <div class="relative flex min-h-dvh flex-col overflow-hidden">
      <app-backdrop />
      <header
        class="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8"
      >
        <a routerLink="/" class="rounded-xl"><app-clinic-mark /></a>
      </header>
      <main
        class="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-start justify-center px-4 pt-2 pb-12 sm:items-center sm:px-8"
        style="view-transition-name: page"
      >
        <router-outlet />
      </main>
    </div>
  `,
  imports: [Backdrop, ClinicMark, RouterLink, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {}
