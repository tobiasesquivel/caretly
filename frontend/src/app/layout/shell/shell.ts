import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Clinic } from '../../core/clinic/clinic';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { Session } from '../../core/session/session';
import { Avatar } from '../../ui/avatar/avatar';
import { Icon } from '../../ui/icon/icon';
import { Sheet } from '../../ui/sheet/sheet';
import { AccountPanel } from '../account-panel/account-panel';
import { ClinicMark } from '../clinic-mark/clinic-mark';
import { NAV_ITEMS } from '../nav/nav-items';

@Component({
  selector: 'app-shell',
  templateUrl: './shell.html',
  imports: [AccountPanel, Avatar, ClinicMark, Icon, RouterLink, RouterOutlet, Sheet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  readonly #router = inject(Router);
  protected readonly session = inject(Session);
  protected readonly clinic = inject(Clinic);
  protected readonly accountOpen = signal(false);

  readonly #url = toSignal(
    this.#router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.#router.url),
    ),
    { initialValue: this.#router.url },
  );

  protected readonly items = computed(() => NAV_ITEMS[this.session.role() ?? 'patient']);
  protected readonly activeIndex = computed(() => {
    const path = this.#url().split('?')[0];
    let best = -1;
    let bestLength = -1;
    this.items().forEach((item, index) => {
      const match = item.exact
        ? path === item.path
        : path === item.path || path.startsWith(item.path + '/');
      if (match && item.path.length > bestLength) {
        best = index;
        bestLength = item.path.length;
      }
    });
    return best;
  });

  protected readonly sideLinks = viewChildren<ElementRef<HTMLElement>>('sideLink');
  protected readonly tabLinks = viewChildren<ElementRef<HTMLElement>>('tabLink');
  protected readonly sidePill = signal({ y: 0, height: 0, visible: false });
  protected readonly tabPill = signal({ x: 0, width: 0, visible: false });

  constructor() {
    afterRenderEffect({
      read: () => {
        const index = this.activeIndex();
        const side = this.sideLinks()[index]?.nativeElement;
        const tab = this.tabLinks()[index]?.nativeElement;
        const sidePill =
          side && side.offsetHeight > 0
            ? { y: side.offsetTop, height: side.offsetHeight, visible: true }
            : { ...untracked(this.sidePill), visible: false };
        const tabPill =
          tab && tab.offsetWidth > 0
            ? { x: tab.offsetLeft, width: tab.offsetWidth, visible: true }
            : { ...untracked(this.tabPill), visible: false };
        if (JSON.stringify(sidePill) !== JSON.stringify(untracked(this.sidePill))) {
          this.sidePill.set(sidePill);
        }
        if (JSON.stringify(tabPill) !== JSON.stringify(untracked(this.tabPill))) {
          this.tabPill.set(tabPill);
        }
      },
    });
  }

  protected closeMenu(menu: HTMLElement): void {
    menu.hidePopover();
  }
}
