import { HttpClient, HttpContext } from '@angular/common/http';
import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SKIP_SESSION } from '../http/skip-session';
import { I18n } from '../i18n/i18n';
import { Me } from './me';

type SessionMessage = { type: 'signedIn' } | { type: 'signedOut' };

@Service()
export class Session {
  readonly #http = inject(HttpClient);
  readonly #router = inject(Router);
  readonly #i18n = inject(I18n);
  readonly #me = signal<Me | null>(null);
  readonly #expired = signal(false);
  readonly #channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('session');

  readonly me = this.#me.asReadonly();
  readonly expired = this.#expired.asReadonly();
  readonly signedIn = computed(() => this.#me() !== null);
  readonly role = computed(() => this.#me()?.role ?? null);

  constructor() {
    if (this.#channel) {
      this.#channel.onmessage = (event: MessageEvent<SessionMessage>) =>
        this.#onMessage(event.data);
      inject(DestroyRef).onDestroy(() => this.#channel?.close());
    }
  }

  async restore(): Promise<void> {
    try {
      const { me } = await firstValueFrom(
        this.#http.get<{ me: Me | null }>('/api/v1/auth/session', {
          context: new HttpContext().set(SKIP_SESSION, true),
        }),
      );
      if (me) {
        this.#set(me);
      } else {
        this.#me.set(null);
      }
    } catch {
      this.#me.set(null);
    }
  }

  signIn(me: Me): void {
    this.#expired.set(false);
    this.#set(me);
    this.#channel?.postMessage({ type: 'signedIn' } satisfies SessionMessage);
  }

  update(changes: Partial<Me>): void {
    this.#me.update((me) => (me ? { ...me, ...changes } : me));
  }

  async signOut(): Promise<void> {
    try {
      await firstValueFrom(
        this.#http.post('/api/v1/auth/logout', null, {
          context: new HttpContext().set(SKIP_SESSION, true),
        }),
      );
    } catch {}
    this.#me.set(null);
    this.#channel?.postMessage({ type: 'signedOut' } satisfies SessionMessage);
    await this.#router.navigateByUrl('/');
  }

  expire(): void {
    if (!this.#me()) {
      return;
    }
    this.#me.set(null);
    this.#expired.set(true);
    void this.#router.navigate(['/ingresar'], { queryParams: { volver: this.#router.url } });
  }

  #set(me: Me): void {
    this.#me.set(me);
    this.#i18n.use(me.language);
  }

  async #onMessage(message: SessionMessage): Promise<void> {
    if (message.type === 'signedOut') {
      this.#me.set(null);
      await this.#router.navigateByUrl('/');
      return;
    }
    await this.restore();
    if (this.#me() && !this.#router.url.startsWith('/app')) {
      await this.#router.navigateByUrl('/app');
    }
  }
}
