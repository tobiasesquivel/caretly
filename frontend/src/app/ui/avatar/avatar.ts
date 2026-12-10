import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { InitialsPipe } from '../../core/format/initials-pipe';

const tones = ['#0A6CF1', '#0891B2', '#12A150', '#D97706', '#7C3AED', '#DB2777'];

@Component({
  selector: 'app-avatar',
  template: `
    @if (src() && !failed()) {
      <img
        [src]="src()"
        [alt]="name()"
        [width]="size()"
        [height]="size()"
        loading="lazy"
        decoding="async"
        (error)="failed.set(true)"
        class="size-full rounded-full object-cover"
      />
    } @else {
      <span
        class="grid size-full place-items-center rounded-full font-semibold tracking-tight select-none"
        [style.background]="'color-mix(in oklab, ' + tone() + ' 14%, var(--surface))'"
        [style.color]="'color-mix(in oklab, ' + tone() + ' 72%, var(--ink))'"
        [style.font-size.px]="size() * 0.38"
        aria-hidden="true"
        >{{ name() | initials }}</span
      >
    }
  `,
  imports: [InitialsPipe],
  host: {
    class: 'inline-block shrink-0 overflow-hidden rounded-full ring-1 ring-line',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Avatar {
  readonly src = input<string | null | undefined>(null);
  readonly name = input('');
  readonly size = input(40);
  protected readonly failed = signal(false);
  protected readonly tone = computed(() => {
    let hash = 0;
    for (const char of this.name()) {
      hash = (hash * 31 + char.charCodeAt(0)) | 0;
    }
    return tones[Math.abs(hash) % tones.length];
  });
}
