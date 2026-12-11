import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Avatar } from '../../../ui/avatar/avatar';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { PrototypeSwitcher } from '../../../ui/prototype-switcher/prototype-switcher';
import { CSS_COLORS, HEX_COLORS, LOGO_VARIANTS, LogoVariant } from './logo-variants';

@Component({
  selector: 'app-proto-lockup',
  template: `
    @if (variant().wordmark) {
      <span
        class="leading-none font-semibold tracking-[-0.045em] text-ink"
        [style.font-size.px]="size() === 'topbar' ? 21 : 23"
        >caretly</span
      >
    } @else {
      <span
        class="inline-block shrink-0"
        [style.width.px]="size() === 'topbar' ? 32 : 36"
        [style.height.px]="size() === 'topbar' ? 32 : 36"
        [innerHTML]="markup()"
      ></span>
      <span class="min-w-0">
        <span class="block truncate text-[15px] leading-tight font-semibold tracking-tight"
          >Caretly</span
        >
        @if (tagline()) {
          <span class="block truncate text-[12px] text-ink-3">Tu salud, a un toque.</span>
        }
      </span>
    }
  `,
  host: { class: 'flex min-w-0 items-center gap-2.5' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ProtoLockup {
  readonly #sanitizer = inject(DomSanitizer);
  readonly variant = input.required<LogoVariant>();
  readonly size = input<'header' | 'sidebar' | 'topbar'>('header');
  readonly tagline = input(false);
  protected readonly markup = computed(() =>
    this.#sanitizer.bypassSecurityTrustHtml(this.variant().mark?.(CSS_COLORS) ?? ''),
  );
}

@Component({
  selector: 'app-logo-prototype-page',
  templateUrl: './logo-prototype-page.html',
  styles: `
    .proto-light {
      color-scheme: light;
    }
    .proto-dark {
      color-scheme: dark;
      --canvas: #0a0d14;
      --surface: #121722;
      --sunken: #1a2030;
      --line: rgb(255 255 255 / 0.08);
      --line-strong: rgb(255 255 255 / 0.14);
      --ink: #f2f5fa;
      --ink-2: #a2acbe;
      --ink-3: #6e7890;
      --sky: #38bdf8;
      --brand-hover: color-mix(in oklab, var(--brand) 85%, white);
      --brand-soft: color-mix(in oklab, var(--brand) 22%, transparent);
      --brand-strong: color-mix(in oklab, var(--brand) 55%, white);
      --material: rgb(18 23 34 / 0.72);
      --shadow-card: 0 0 0 1px rgb(255 255 255 / 0.04);
    }
  `,
  imports: [ProtoLockup, Avatar, Button, Icon, PrototypeSwitcher, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoPrototypePage {
  readonly #sanitizer = inject(DomSanitizer);
  readonly #document = inject(DOCUMENT);
  readonly variant = input<string>();
  protected readonly variants = LOGO_VARIANTS;
  protected readonly options = LOGO_VARIANTS.map(({ key, name }) => ({ key, name }));
  protected readonly thumbs = LOGO_VARIANTS.map((v) => ({
    key: v.key,
    url: this.#sanitizer.bypassSecurityTrustUrl(
      'data:image/svg+xml,' + encodeURIComponent(v.favicon(HEX_COLORS)),
    ),
  }));
  protected readonly themes = ['light', 'dark'] as const;
  protected readonly navItems = [
    { icon: 'home', label: 'Inicio' },
    { icon: 'calendar', label: 'Turnos' },
    { icon: 'users', label: 'Usuarios' },
    { icon: 'chart', label: 'Informes' },
    { icon: 'settings', label: 'Configuración' },
  ];
  protected readonly current = computed(
    () => LOGO_VARIANTS.find((v) => v.key === this.variant()) ?? LOGO_VARIANTS[0],
  );
  readonly #faviconHref = computed(
    () => 'data:image/svg+xml,' + encodeURIComponent(this.current().favicon(HEX_COLORS)),
  );
  protected readonly favicon = computed(() =>
    this.#sanitizer.bypassSecurityTrustUrl(this.#faviconHref()),
  );

  constructor() {
    effect(() => {
      const link = this.#document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (link) link.href = this.#faviconHref();
    });
  }
}
