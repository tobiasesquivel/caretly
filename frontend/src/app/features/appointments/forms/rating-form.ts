import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { Stars } from '../../../ui/stars/stars';

@Component({
  selector: 'app-rating-form',
  template: `
    <div class="appear text-center">
      <p class="text-[17px] font-semibold">{{ 'appointments.rateTitle' | t }}</p>
      <app-stars
        class="mt-4"
        [(value)]="stars"
        [size]="38"
        [label]="'appointments.rateTitle' | t"
      />
      <textarea
        class="input mt-5 text-left"
        rows="3"
        maxlength="500"
        [placeholder]="'appointments.rateCommentPlaceholder' | t"
        [value]="comment()"
        (input)="comment.set($any($event.target).value)"
        [attr.aria-label]="'appointments.rateComment' | t"
      ></textarea>
      <div class="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button appButton type="button" variant="secondary" (click)="back.emit()">
          {{ 'common.back' | t }}
        </button>
        <button
          appButton
          type="button"
          [disabled]="stars() === 0"
          [pending]="pending()"
          (click)="confirmed.emit({ stars: stars(), comment: comment().trim() || null })"
        >
          {{ 'appointments.send' | t }}
        </button>
      </div>
    </div>
  `,
  imports: [Button, Stars, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingForm {
  readonly pending = input(false);
  readonly confirmed = output<{ stars: number; comment: string | null }>();
  readonly back = output<void>();
  protected readonly stars = signal(0);
  protected readonly comment = signal('');
}
