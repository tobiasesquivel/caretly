import { Service, signal } from '@angular/core';
import { Toast, ToastTone } from './toast';

interface ToastOptions {
  tone?: ToastTone;
  actionLabel?: string;
  action?: () => void;
  duration?: number;
}

@Service()
export class Toaster {
  readonly #toasts = signal<Toast[]>([]);
  readonly #timers = new Map<number, ReturnType<typeof setTimeout>>();
  #next = 1;

  readonly toasts = this.#toasts.asReadonly();

  show(message: string, options: ToastOptions = {}): number {
    const toast: Toast = {
      id: this.#next++,
      message,
      tone: options.tone ?? 'neutral',
      actionLabel: options.actionLabel,
      action: options.action,
      duration: options.duration ?? (options.action ? 5000 : 3500),
    };
    this.#toasts.update((list) => [...list.slice(-2), toast]);
    this.#schedule(toast);
    return toast.id;
  }

  success(message: string, options: Omit<ToastOptions, 'tone'> = {}): number {
    return this.show(message, { ...options, tone: 'success' });
  }

  error(message: string, options: Omit<ToastOptions, 'tone'> = {}): number {
    return this.show(message, { ...options, tone: 'danger', duration: options.duration ?? 5000 });
  }

  pause(id: number): void {
    clearTimeout(this.#timers.get(id));
  }

  resume(id: number): void {
    const toast = this.#toasts().find((t) => t.id === id);
    if (toast) {
      this.#schedule({ ...toast, duration: 2000 });
    }
  }

  dismiss(id: number): void {
    clearTimeout(this.#timers.get(id));
    this.#timers.delete(id);
    this.#toasts.update((list) => list.filter((t) => t.id !== id));
  }

  #schedule(toast: Toast): void {
    clearTimeout(this.#timers.get(toast.id));
    this.#timers.set(
      toast.id,
      setTimeout(() => this.dismiss(toast.id), toast.duration),
    );
  }
}
