import { Service, computed, effect, inject, signal, untracked } from '@angular/core';
import { PagedMemory } from '../../core/http/paged-memory';
import { Session } from '../../core/session/session';
import { PatientSummary } from './patients-api';

@Service()
export class PatientsMemory {
  readonly search = signal('');
  readonly page = signal<PagedMemory<PatientSummary> | undefined>(undefined);
  readonly #session = inject(Session);
  readonly owner = computed(() => this.#session.me()?.id ?? null);

  constructor() {
    effect(() => {
      this.owner();
      untracked(() => {
        this.search.set('');
        this.page.set(undefined);
      });
    });
  }

  find(id: string | undefined): PatientSummary | null {
    return this.page()?.page.items.find((patient) => patient.id === id) ?? null;
  }
}
