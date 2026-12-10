import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Glyph = 'waiting' | 'scheduled' | 'done' | 'stopped' | 'refused';

const looks: Record<string, { glyph: Glyph; tone: string }> = {
  pending: { glyph: 'waiting', tone: 'text-warning' },
  accepted: { glyph: 'scheduled', tone: 'text-brand' },
  completed: { glyph: 'done', tone: 'text-success' },
  cancelled: { glyph: 'stopped', tone: 'text-ink-3' },
  rejected: { glyph: 'refused', tone: 'text-danger' },
  noShow: { glyph: 'refused', tone: 'text-danger' },
  active: { glyph: 'done', tone: 'text-success' },
  disabled: { glyph: 'stopped', tone: 'text-ink-3' },
  pendingApproval: { glyph: 'waiting', tone: 'text-warning' },
  pendingVerification: { glyph: 'waiting', tone: 'text-sky' },
};

@Component({
  selector: 'app-status-glyph',
  template: `<svg
    viewBox="0 0 14 14"
    width="14"
    height="14"
    aria-hidden="true"
    class="shrink-0 transition-colors duration-300"
    [class]="look().tone"
  >
    @switch (look().glyph) {
      @case ('waiting') {
        <circle
          cx="7"
          cy="7"
          r="5.75"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-dasharray="2.4 1.8"
        />
      }
      @case ('scheduled') {
        <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" stroke-width="1.5" />
        <circle cx="7" cy="7" r="2.5" fill="currentColor" />
      }
      @case ('done') {
        <circle cx="7" cy="7" r="6.5" fill="currentColor" />
        <path
          d="m4.4 7.2 1.8 1.8 3.5-3.6"
          fill="none"
          stroke="var(--surface)"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
      @case ('stopped') {
        <circle cx="7" cy="7" r="5.75" fill="none" stroke="currentColor" stroke-width="1.5" />
        <path d="m3 11 8-8" stroke="currentColor" stroke-width="1.5" />
      }
      @case ('refused') {
        <circle cx="7" cy="7" r="6.5" fill="currentColor" />
        <path
          d="m4.9 4.9 4.2 4.2m0-4.2-4.2 4.2"
          stroke="var(--surface)"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      }
    }
  </svg>`,
  host: { class: 'inline-flex shrink-0' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusGlyph {
  readonly status = input.required<string>();
  protected readonly look = computed(() => looks[this.status()] ?? looks['cancelled']);
}
