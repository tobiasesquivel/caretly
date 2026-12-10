import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { InitialsPipe } from '../../core/format/initials-pipe';

const tones = [
  ['#E0EDFF', '#0A58C9'],
  ['#DDF4FB', '#03729A'],
  ['#E3F6EC', '#0E7A41'],
  ['#FFF1DD', '#9A5300'],
  ['#F1E8FF', '#6B3FC4'],
  ['#FFE7EC', '#B4234A'],
];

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
        [style.background]="tone()[0]"
        [style.color]="tone()[1]"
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
