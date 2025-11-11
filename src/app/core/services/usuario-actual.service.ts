import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { UsuarioDTO } from '@features/usuarios/usuarios/modelos/usuarioDTO';
import { PacienteDTO } from '@features/usuarios/pacientes/modelos/pacienteDTO';
import { EspecialistaDTO } from '@features/usuarios/especialistas/modelos/especialistaDTO';
import { AdministradorDTO } from '@features/usuarios/administradores/models/administradorDTO';

export interface UsuarioActual {
  usuario: UsuarioDTO;
  paciente?: PacienteDTO;
  especialista?: EspecialistaDTO;
  administrador?: AdministradorDTO;
}

@Injectable({
  providedIn: 'root',
})
export class UsuarioActualService {
  private usuarioActualSubject = new BehaviorSubject<UsuarioActual | null>(null);
  public usuarioActual$: Observable<UsuarioActual | null> = this.usuarioActualSubject.asObservable();

  constructor() {}

  /**
   * Establece la información del usuario actual
   */
  setUsuarioActual(usuarioActual: UsuarioActual): void {
    this.usuarioActualSubject.next(usuarioActual);
  }

  /**
   * Obtiene la información del usuario actual (sincrónico)
   */
  getUsuarioActual(): UsuarioActual | null {
    return this.usuarioActualSubject.value;
  }

  /**
   * Obtiene el ID del paciente si existe
   */
  getIdPaciente(): number | null {
    const usuarioActual = this.getUsuarioActual();
    return usuarioActual?.paciente?.id ?? null;
  }

  /**
   * Obtiene el ID del especialista si existe
   */
  getIdEspecialista(): number | null {
    const usuarioActual = this.getUsuarioActual();
    return usuarioActual?.especialista?.id ?? null;
  }

  /**
   * Obtiene el ID del administrador si existe
   */
  getIdAdministrador(): number | null {
    const usuarioActual = this.getUsuarioActual();
    return usuarioActual?.administrador?.id ?? null;
  }

  /**
   * Verifica si el usuario actual es un paciente
   */
  esPaciente(): boolean {
    return this.getUsuarioActual()?.paciente !== undefined;
  }

  /**
   * Verifica si el usuario actual es un especialista
   */
  esEspecialista(): boolean {
    return this.getUsuarioActual()?.especialista !== undefined;
  }

  /**
   * Verifica si el usuario actual es un administrador
   */
  esAdministrador(): boolean {
    return this.getUsuarioActual()?.administrador !== undefined;
  }

  /**
   * Limpia la información del usuario actual (logout)
   */
  limpiarUsuarioActual(): void {
    this.usuarioActualSubject.next(null);
  }
}

