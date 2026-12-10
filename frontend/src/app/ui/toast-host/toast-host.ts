import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Toaster } from '../../core/toast/toaster';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-toast-host',
  template: `
    <div
      class="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6"
      aria-live="polite"
      role="status"
    >
      @for (toast of toaster.toasts(); track toast.id) {
        <div
          class="material pointer-events-auto flex max-w-[min(440px,100%)] items-center gap-3 rounded-2xl py-2.5 pr-2.5 pl-4 text-[14px] font-medium text-ink shadow-raised ring-1 ring-line"
          style="animation: toast-in var(--duration-smooth) var(--ease-spring-smooth) both"
          animate.leave="toast-leave"
          (pointerenter)="toaster.pause(toast.id)"
          (pointerleave)="toaster.resume(toast.id)"
        >
          @switch (toast.tone) {
            @case ('success') {
              <app-icon name="check-circle" [size]="20" class="text-success" />
            }
            @case ('danger') {
              <app-icon name="alert" [size]="20" class="text-danger" />
            }
            @default {
              <app-icon name="info" [size]="20" class="text-brand" />
            }
          }
          <span class="min-w-0 flex-1 py-1">{{ toast.message }}</span>
          @if (toast.action) {
            <button
              type="button"
              class="pressable h-8 rounded-[10px] px-3 text-[13px] font-semibold text-brand hover:bg-brand-soft"
              (click)="toast.action(); toaster.dismiss(toast.id)"
            >
              {{ toast.actionLabel }}
            </button>
          }
        </div>
      }
    </div>
  `,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHost {
  protected readonly toaster = inject(Toaster);
}
