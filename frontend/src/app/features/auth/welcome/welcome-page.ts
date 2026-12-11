import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CatalogApi } from '../../../core/catalog/catalog-api';
import { Clinic } from '../../../core/clinic/clinic';
import { loader } from '../../../core/http/loader';
import { I18n } from '../../../core/i18n/i18n';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { prefersReducedMotion } from '../../../core/motion/reduced-motion';
import { productName } from '../../../core/product-name';
import { Session } from '../../../core/session/session';
import { ClinicMark } from '../../../layout/clinic-mark/clinic-mark';
import { Icon } from '../../../ui/icon/icon';
import { Sheet } from '../../../ui/sheet/sheet';

const illustrations = new Set([
  'heart',
  'stethoscope',
  'skin',
  'lungs',
  'brain',
  'tooth',
  'eye',
  'ear',
  'baby',
  'bone',
]);

@Component({
  selector: 'app-welcome-page',
  templateUrl: './welcome-page.html',
  imports: [ClinicMark, Icon, RouterLink, Sheet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WelcomePage {
  readonly #catalog = inject(CatalogApi);
  readonly #i18n = inject(I18n);
  readonly #router = inject(Router);
  protected readonly clinic = inject(Clinic);
  protected readonly session = inject(Session);
  protected readonly productName = productName;
  protected readonly menuOpen = signal(false);
  protected readonly canRegister = computed(() => {
    const settings = this.clinic.settings();
    return !settings || settings.allowPatientRegistration || settings.allowSpecialistRegistration;
  });
  protected readonly hasContact = computed(() => {
    const settings = this.clinic.settings();
    return settings?.address || settings?.phone || settings?.email || settings?.website;
  });
  protected readonly mapLink = computed(
    () =>
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(this.clinic.settings()?.address ?? ''),
  );
  protected readonly links = computed(() => [
    { id: 'especialidades', label: 'welcome.specialtiesTitle' },
    { id: 'portal', label: 'welcome.portal' },
    ...(this.clinic.settings() ? [{ id: 'horarios', label: 'welcome.hoursNav' }] : []),
    ...(this.hasContact() ? [{ id: 'contacto', label: 'welcome.contact' }] : []),
  ]);

  protected readonly specialties = loader({ stream: () => this.#catalog.specialties() });
  protected readonly cards = computed(() =>
    (this.specialties.value() ?? []).map((specialty) => {
      const booking = this.#router.createUrlTree(['/app/pedir-turno'], {
        queryParams: { especialidad: specialty.id },
      });
      return {
        ...specialty,
        image: illustrations.has(specialty.icon) ? '/welcome/' + specialty.icon + '.webp' : null,
        link: this.session.signedIn()
          ? booking
          : this.#router.createUrlTree(['/ingresar'], {
              queryParams: { volver: booking.toString() },
            }),
      };
    }),
  );
  protected readonly benefitWords = computed(() => this.#i18n.t('welcome.benefits').split(' '));
  protected readonly revealed = signal(false);
  private readonly benefit = viewChild.required<ElementRef<HTMLElement>>('benefit');
  private readonly rail = viewChild.required<ElementRef<HTMLElement>>('rail');
  protected readonly atStart = signal(true);
  protected readonly atEnd = signal(true);

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          this.revealed.set(true);
          observer.disconnect();
        }
      });
      observer.observe(this.benefit().nativeElement);
      destroy.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect((onCleanup) => {
      const rail = this.rail().nativeElement;
      if (!this.cards().length) return;
      const observer = new ResizeObserver(() => this.updateEdges());
      observer.observe(rail);
      onCleanup(() => observer.disconnect());
    });
  }

  protected jump(event: MouseEvent, id: string): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.menuOpen.set(false);
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      section?.focus({ preventScroll: true });
      section?.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    });
  }

  protected updateEdges(): void {
    const rail = this.rail().nativeElement;
    this.atStart.set(rail.scrollLeft <= 1);
    this.atEnd.set(rail.scrollWidth - rail.clientWidth - rail.scrollLeft <= 1);
  }

  protected slide(direction: number): void {
    const rail = this.rail().nativeElement;
    rail.scrollBy({
      left: direction * rail.clientWidth,
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
    });
  }

  protected readonly hours = computed(() => {
    const settings = this.clinic.settings();
    if (!settings) return [];
    const weekday = new Intl.DateTimeFormat(this.#i18n.locale(), {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const hour12 = this.#i18n.language() === 'en';
    const time = new Intl.DateTimeFormat(this.#i18n.locale(), {
      hour: hour12 ? 'numeric' : '2-digit',
      minute: '2-digit',
      hourCycle: hour12 ? 'h12' : 'h23',
      timeZone: 'UTC',
    });
    const format = (value: string) => time.format(new Date('2024-01-01T' + value + 'Z'));
    return [1, 2, 3, 4, 5, 6, 0].map((day) => {
      const row = settings.openingHours.find((h) => h.day === day);
      const name = weekday.format(new Date(Date.UTC(2024, 0, 7 + day)));
      return {
        day,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        range: row?.isOpen ? format(row.opens) + ' – ' + format(row.closes) : null,
      };
    });
  });
}
